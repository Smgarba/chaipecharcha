import assert from "node:assert/strict";

const BASE = (process.env.TEST_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const DEMO_PW = process.env.DEMO_SEED_PASSWORD || "Chai@2026";
const ADMIN_PW = process.env.ADMIN_SEED_PASSWORD || "ItnAdmin@2026";

let passed = 0;
let failed = 0;

async function req(path, { method = "GET", token, partnerToken, body, headers = {} } = {}) {
  const hdrs = { ...headers };
  if (body !== undefined && !hdrs["Content-Type"]) {
    hdrs["Content-Type"] = "application/json";
  }
  if (token) hdrs.Authorization = `Bearer ${token}`;
  if (partnerToken) hdrs["X-Partner-Token"] = partnerToken;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: hdrs,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: res.status, headers: res.headers, json };
}

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}\n      ${err?.message || err}`);
  }
}

async function login(identifier, password) {
  const res = await req("/api/auth/login", {
    method: "POST",
    body: { identifier, password }
  });
  assert.equal(res.status, 200, `Login failed for ${identifier}: ${res.status} ${JSON.stringify(res.json)}`);
  assert.ok(res.json?.token, `Missing token for ${identifier}`);
  return res.json;
}

function assertNoStore(res, label) {
  const cc = String(res.headers.get("cache-control") || "").toLowerCase();
  assert.ok(cc.includes("no-store"), `${label} missing Cache-Control: no-store (got "${cc}")`);
}

async function main() {
  console.log(`\nRunning Chuskify Security & Isolation Test Suite against ${BASE}\n`);

  // 1. Unauthenticated access must return 401 on all private routes
  await test("Anonymous requests rejected (401) on private customer, admin & delivery APIs", async () => {
    const routes = [
      "/api/orders/mine",
      "/api/orders/ord_live_2",
      "/api/orders/ord_live_2/invoice",
      "/api/users/me/export",
      "/api/users/me/addresses",
      "/api/auth/sessions",
      "/api/admin/orders/search?q=9826",
      "/api/admin/overview",
      "/api/admin/security/events",
      "/api/delivery/partners/dp_1/orders"
    ];
    for (const r of routes) {
      const res = await req(r);
      assert.equal(res.status, 401, `Expected 401 for anonymous GET ${r}, got ${res.status}`);
    }
  });

  // 2. Public community directory must strip all private/PII fields
  await test("GET /api/users strips PII, wallet, loyalty, referral, and security fields", async () => {
    const res = await req("/api/users");
    assert.equal(res.status, 200);
    const list = res.json?.users || [];
    assert.ok(list.length > 0, "Expected public community users");
    const forbiddenFields = [
      "phone",
      "email",
      "contactEmail",
      "walletCoins",
      "walletHistory",
      "loyaltyCardNumber",
      "referralCode",
      "savedAddresses",
      "passwordHash",
      "salt",
      "isBlocked",
      "isRestricted",
      "codBlocked",
      "codCancelCount"
    ];
    for (const u of list) {
      for (const f of forbiddenFields) {
        assert.equal(Object.prototype.hasOwnProperty.call(u, f), false, `Public user leaked forbidden field: ${f}`);
      }
    }
  });

  // Sign in as Rahul (customer A), Ananya (customer B), Support Agent (staff), Admin
  const rahul = await login("rahul@chaipecharcha.in", DEMO_PW);
  const ananya = await login("ananya@chaipecharcha.in", DEMO_PW);
  const supportAgent = await login("priya.agent@chaipecharcha.in", DEMO_PW);
  const admin = await login("admin@chaipecharcha.in", ADMIN_PW);

  // 3. Cache-Control: no-store on private customer & admin responses
  await test("Private responses send Cache-Control: no-store", async () => {
    const rOrders = await req("/api/orders/mine", { token: rahul.token });
    assert.equal(rOrders.status, 200);
    assertNoStore(rOrders, "/api/orders/mine");

    const rExport = await req("/api/users/me/export", { token: rahul.token });
    assert.equal(rExport.status, 200);
    assertNoStore(rExport, "/api/users/me/export");

    const rAddr = await req("/api/users/me/addresses", { token: rahul.token });
    assert.equal(rAddr.status, 200);
    assertNoStore(rAddr, "/api/users/me/addresses");

    const rAdmin = await req("/api/admin/overview", { token: admin.token });
    assert.equal(rAdmin.status, 200);
    assertNoStore(rAdmin, "/api/admin/overview");
  });

  // 4. Customer A sees own order & invoice, CANNOT access Customer B's order/invoice/cancel/retry
  await test("Customer order ownership & IDOR protection (read, invoice, cancel, retry)", async () => {
    const ownOrder = await req("/api/orders/ord_live_1", { token: rahul.token });
    assert.equal(ownOrder.status, 200, `Rahul should view own order, got ${ownOrder.status}`);
    assert.equal(ownOrder.json?.order?.userId, rahul.user.id);

    const ownInvoice = await req("/api/orders/ord_live_1/invoice", { token: rahul.token });
    assert.equal(ownInvoice.status, 200);

    const crossRead = await req("/api/orders/ord_live_2", { token: rahul.token });
    assert.equal(crossRead.status, 403, `Expected 403 on cross-user order read, got ${crossRead.status}`);

    const crossInvoice = await req("/api/orders/ord_live_2/invoice", { token: rahul.token });
    assert.equal(crossInvoice.status, 403, `Expected 403 on cross-user invoice, got ${crossInvoice.status}`);

    const crossCancel = await req("/api/orders/ord_live_2/cancel", {
      method: "POST",
      token: rahul.token,
      body: { reason: "unauthorized attempt" }
    });
    assert.equal(crossCancel.status, 403, `Expected 403 on cross-user cancel, got ${crossCancel.status}`);

    const crossRetry = await req("/api/orders/ord_live_2/retry-payment", {
      method: "POST",
      token: rahul.token,
      body: { paymentMethod: "COD" }
    });
    assert.equal(crossRetry.status, 403, `Expected 403 on cross-user retry-payment, got ${crossRetry.status}`);
  });

  // 5. Parameter tampering on /api/orders/mine (userId & phone ignored)
  await test("Parameter tampering on /api/orders/mine never leaks another customer's orders", async () => {
    const tampered = await req(
      `/api/orders/mine?userId=${encodeURIComponent(ananya.user.id)}&phone=${encodeURIComponent(ananya.user.phone || "9826022334")}`,
      { token: rahul.token }
    );
    assert.equal(tampered.status, 200);
    const orders = tampered.json?.orders || [];
    assert.ok(orders.length > 0, "Expected Rahul's own orders");
    for (const o of orders) {
      assert.equal(o.userId, rahul.user.id, `Leaked foreign order ${o.id} belonging to ${o.userId}`);
    }
    assert.equal(orders.some((o) => o.id === "ord_live_2"), false);
  });

  // 6. Support ticket ownership & IDOR protection
  await test("Support ticket cross-user reply & lookup blocked", async () => {
    const crossList = await req("/api/support/tickets?scope=mine&phone=9826011223", {
      token: ananya.token
    });
    assert.equal(crossList.status, 200);
    assert.equal(
      (crossList.json?.tickets || []).some((t) => t.id === "tkt_1"),
      false,
      "Ananya must not see Rahul's support ticket tkt_1 via phone tampering"
    );

    const crossReply = await req("/api/support/tickets/tkt_1/messages", {
      method: "POST",
      token: ananya.token,
      body: { text: "Trying to hijack Rahul's ticket", asAdmin: false }
    });
    assert.equal(crossReply.status, 403, `Expected 403 on cross-user ticket reply, got ${crossReply.status}`);
  });

  // 7. Customer saved addresses CRUD isolated to owner
  await test("Saved addresses CRUD works for owner and stays isolated", async () => {
    const created = await req("/api/users/me/addresses", {
      method: "POST",
      token: rahul.token,
      body: { label: "Test Hostel", address: "Scheme 54 Room 204", area: "Vijay Nagar", landmark: "Near Gate 2" }
    });
    assert.equal(created.status, 201, `Expected 201 creating address, got ${created.status}`);
    const addrId = created.json?.address?.id;
    assert.ok(addrId);

    const ananyaList = await req("/api/users/me/addresses", { token: ananya.token });
    assert.equal((ananyaList.json?.addresses || []).some((a) => a.id === addrId), false);

    const crossDel = await req(`/api/users/me/addresses/${addrId}`, {
      method: "DELETE",
      token: ananya.token
    });
    assert.equal(crossDel.status, 404, `Ananya must not delete Rahul's address (got ${crossDel.status})`);

    const ownDel = await req(`/api/users/me/addresses/${addrId}`, {
      method: "DELETE",
      token: rahul.token
    });
    assert.equal(ownDel.status, 200);
  });

  // 8. Normal customer CANNOT search orders or access any admin/RBAC API
  await test("Normal customer blocked (403) from admin order search, overview, security logs & role APIs", async () => {
    const checks = [
      ["/api/admin/orders/search?q=9826", "GET"],
      ["/api/admin/overview", "GET"],
      ["/api/admin/security/events", "GET"],
      ["/api/admin/audit/verify", "GET"],
      ["/api/admin/users/usr_ananya_1/role", "PATCH", { role: "admin" }],
      ["/api/admin/users/usr_rahul_1/wallet", "POST", { amount: 500, reason: "hack" }],
      ["/api/admin/menu/bulk-price", "POST", { percentChange: 5 }]
    ];
    for (const [path, method, body] of checks) {
      const res = await req(path, { method, token: rahul.token, body });
      assert.equal(res.status, 403, `Expected 403 for customer ${method} ${path}, got ${res.status}`);
    }
  });

  // 9. RBAC least-privilege enforcement for support_agent vs super admin
  await test("RBAC: support_agent can search orders (masked) but is blocked (403) from finance, role & security APIs", async () => {
    const searchRes = await req("/api/admin/orders/search?q=9826022334", { token: supportAgent.token });
    assert.equal(searchRes.status, 200, `Expected 200 for support_agent order search, got ${searchRes.status}`);
    assertNoStore(searchRes, "/api/admin/orders/search");
    const found = (searchRes.json?.orders || []).find((o) => o.id === "ord_live_2");
    assert.ok(found, "Expected support_agent to locate order by phone");
    assert.ok(String(found.customerPhone || "").includes("*"), "Expected support_agent view to mask customerPhone");
    assert.equal(found.deliveryOtp, undefined, "Expected support_agent view to omit deliveryOtp");

    const overviewRes = await req("/api/admin/overview", { token: supportAgent.token });
    assert.equal(overviewRes.status, 200);
    assert.equal((overviewRes.json?.expenses || []).length, 0, "support_agent overview must omit expenses");
    assert.equal((overviewRes.json?.users || []).length, 0, "support_agent overview must omit user directory");

    const forbidden = [
      ["/api/admin/security/events", "GET"],
      ["/api/admin/audit/verify", "GET"],
      ["/api/admin/users/usr_rahul_1/role", "PATCH", { role: "admin" }],
      ["/api/admin/users/usr_rahul_1/wallet", "POST", { amount: 100, reason: "test" }],
      ["/api/admin/expenses", "POST", { category: "Test", amount: 10, note: "nope" }],
      ["/api/admin/delivery-partners/dp_1/settle-cod", "POST", {}],
      ["/api/admin/coupons", "POST", { code: "NOPE10", title: "Nope", discountType: "flat", discountValue: 10 }],
      ["/api/admin/menu/bulk-price", "POST", { percentChange: 5 }],
      ["/api/admin/orders/ord_live_1/verify-payment", "POST", { status: "Verified" }]
    ];
    for (const [path, method, body] of forbidden) {
      const res = await req(path, { method, token: supportAgent.token, body });
      assert.equal(res.status, 403, `Expected 403 for support_agent ${method} ${path}, got ${res.status}`);
    }
  });

  // 10. Super Admin has full access to order search (unmasked) and security event monitoring
  await test("Admin can search all orders (unmasked) and view security events", async () => {
    const searchRes = await req("/api/admin/orders/search?q=ITN-2040", { token: admin.token });
    assert.equal(searchRes.status, 200);
    const found = (searchRes.json?.orders || []).find((o) => o.id === "ord_live_2");
    assert.ok(found, "Admin should find ITN-2040");

    const secRes = await req("/api/admin/security/events", { token: admin.token });
    assert.equal(secRes.status, 200);
    assert.ok(Array.isArray(secRes.json?.events) && secRes.json.events.length > 0, "Expected recorded security events");
  });

  // 11. Delivery partner token isolation (Partner 1 cannot read/edit Partner 2)
  await test("Delivery partner authentication & cross-partner isolation", async () => {
    const p1Login = await req("/api/delivery/login", { method: "POST", body: { phone: "9981001122" } });
    assert.equal(p1Login.status, 200);
    assert.ok(p1Login.json?.partnerToken, "Expected signed partnerToken");
    const p1Token = p1Login.json.partnerToken;

    const p1Orders = await req("/api/delivery/partners/dp_1/orders", { partnerToken: p1Token });
    assert.equal(p1Orders.status, 200);

    const crossOrders = await req("/api/delivery/partners/dp_2/orders", { partnerToken: p1Token });
    assert.equal(crossOrders.status, 403, `Expected 403 for dp_1 reading dp_2 orders, got ${crossOrders.status}`);

    const crossUpi = await req("/api/delivery/partners/dp_2/upi", {
      method: "PATCH",
      partnerToken: p1Token,
      body: { upiId: "attacker@ybl" }
    });
    assert.equal(crossUpi.status, 403, `Expected 403 for dp_1 modifying dp_2 UPI, got ${crossUpi.status}`);

    const crossStage = await req("/api/delivery/orders/ord_past_1/stage", {
      method: "POST",
      partnerToken: p1Token,
      body: { partnerId: "dp_1", stage: "Accepted" }
    });
    assert.equal(crossStage.status, 403, `Expected 403 for dp_1 mutating dp_2's order ord_past_1, got ${crossStage.status}`);
  });

  // 12. Password reset anti-enumeration returns generic 401
  await test("Password reset prevents account enumeration with generic 401", async () => {
    const nonExistent = await req("/api/auth/reset-password", {
      method: "POST",
      body: { identifier: "nobody_xyz_999@chuskify.live", phone: "9999999999", newPassword: "NewPassword@123" }
    });
    const wrongPhone = await req("/api/auth/reset-password", {
      method: "POST",
      body: { identifier: "rahul@chaipecharcha.in", phone: "9111111111", newPassword: "NewPassword@123" }
    });
    assert.equal(nonExistent.status, 401);
    assert.equal(wrongPhone.status, 401);
    assert.equal(nonExistent.json?.error, wrongPhone.json?.error, "Error messages must match to prevent enumeration");
  });

  // 13. Session revocation on logout (old token immediately rejected with 401)
  await test("Session revocation: logout immediately invalidates bearer token", async () => {
    const temp = await login("vikram@chaipecharcha.in", DEMO_PW);
    const before = await req("/api/orders/mine", { token: temp.token });
    assert.equal(before.status, 200);

    const out = await req("/api/auth/logout", { method: "POST", token: temp.token });
    assert.equal(out.status, 200);

    const after = await req("/api/orders/mine", { token: temp.token });
    assert.equal(after.status, 401, `Logged-out token must return 401, got ${after.status}`);
  });

  // 14. Password change rotates session & revokes prior sessions
  await test("Password change rotates session token and revokes old session", async () => {
    const s1 = await login("vikram@chaipecharcha.in", DEMO_PW);
    const s2 = await login("vikram@chaipecharcha.in", DEMO_PW);

    const chg = await req("/api/users/me/change-password", {
      method: "POST",
      token: s1.token,
      body: { currentPassword: DEMO_PW, newPassword: "TempPassword@2026" }
    });
    assert.equal(chg.status, 200, `Expected 200 changing password, got ${chg.status} ${JSON.stringify(chg.json)}`);
    assert.ok(chg.json?.token, "Expected rotated token");

    try {
      const old1 = await req("/api/orders/mine", { token: s1.token });
      const old2 = await req("/api/orders/mine", { token: s2.token });
      assert.equal(old1.status, 401, `Old token s1 must return 401 after password change, got ${old1.status}`);
      assert.equal(old2.status, 401, `Old token s2 must return 401 after password change, got ${old2.status}`);

      const fresh = await req("/api/orders/mine", { token: chg.json.token });
      assert.equal(fresh.status, 200, "Rotated token should remain active");
    } finally {
      // Restore Vikram's password back to demo password and revoke test session
      const restored = await req("/api/users/me/change-password", {
        method: "POST",
        token: chg.json.token,
        body: { currentPassword: "TempPassword@2026", newPassword: DEMO_PW }
      });
      if (restored.json?.token) {
        await req("/api/auth/logout", { method: "POST", token: restored.json.token });
      }
    }
  });

  // 15. New Admin Audit Logs, Roles & Analytics APIs reject anonymous, customer & unauthorized staff
  await test("Audit Logs, Roles & Dashboard Analytics enforce RBAC (401/403)", async () => {
    const newRoutes = [
      "/api/admin/audit-logs",
      "/api/admin/audit-logs/export",
      "/api/admin/roles",
      "/api/admin/analytics/dashboard"
    ];
    for (const r of newRoutes) {
      const anon = await req(r);
      assert.equal(anon.status, 401, `Anonymous GET ${r} must return 401, got ${anon.status}`);
      const cust = await req(r, { token: rahul.token });
      assert.equal(cust.status, 403, `Customer GET ${r} must return 403, got ${cust.status}`);
    }
    const agentAudit = await req("/api/admin/audit-logs", { token: supportAgent.token });
    assert.equal(agentAudit.status, 403, `support_agent GET /api/admin/audit-logs must return 403, got ${agentAudit.status}`);
    const agentExport = await req("/api/admin/audit-logs/export", { token: supportAgent.token });
    assert.equal(agentExport.status, 403, `support_agent GET /api/admin/audit-logs/export must return 403, got ${agentExport.status}`);
  });

  // 16. Admin can read dashboard analytics, roles matrix & paginated audit logs (with no-store)
  let firstAuditId = null;
  await test("Admin retrieves analytics dashboard, roles matrix & audit logs with Cache-Control: no-store", async () => {
    const dash = await req("/api/admin/analytics/dashboard", { token: admin.token });
    assert.equal(dash.status, 200, `Dashboard analytics expected 200, got ${dash.status}`);
    assertNoStore(dash, "/api/admin/analytics/dashboard");
    assert.ok(dash.json?.kpis && Array.isArray(dash.json?.trend), "Dashboard response missing kpis/trend");

    const roles = await req("/api/admin/roles", { token: admin.token });
    assert.equal(roles.status, 200, `Roles expected 200, got ${roles.status}`);
    assertNoStore(roles, "/api/admin/roles");
    assert.ok(Array.isArray(roles.json?.roles) && roles.json.roles.length > 0, "Expected non-empty roles matrix");

    const logs = await req("/api/admin/audit-logs?page=1&limit=20", { token: admin.token });
    assert.equal(logs.status, 200, `Audit logs expected 200, got ${logs.status}`);
    assertNoStore(logs, "/api/admin/audit-logs");
    assert.ok(Array.isArray(logs.json?.items) && logs.json.items.length > 0, "Expected audit logs");
    assert.ok(logs.json?.summary && logs.json?.pagination, "Expected summary & pagination metadata");
    firstAuditId = logs.json.items[0].id;

    // Secret fields must never be exposed in audit logs
    const serialized = JSON.stringify(logs.json.items);
    assert.equal(serialized.includes(ADMIN_PW), false, "Audit log leaked admin password!");
    assert.equal(serialized.includes(DEMO_PW), false, "Audit log leaked demo password!");
    assert.equal(serialized.includes(admin.token), false, "Audit log leaked bearer token!");

    const detail = await req(`/api/admin/audit-logs/${firstAuditId}`, { token: admin.token });
    assert.equal(detail.status, 200, `Audit log detail expected 200, got ${detail.status}`);
    assertNoStore(detail, "/api/admin/audit-logs/:id");
    assert.equal(detail.json?.event?.id, firstAuditId);
  });

  // 17. Audit logs are strictly immutable (PATCH / PUT / DELETE -> 403 + logs CRITICAL tamper attempt)
  await test("Audit log mutation attempts (PATCH/PUT/DELETE) return 403 and log AUDIT_TAMPER_ATTEMPT", async () => {
    assert.ok(firstAuditId, "Need valid audit log ID");
    for (const method of ["PATCH", "PUT", "DELETE"]) {
      const res = await req(`/api/admin/audit-logs/${firstAuditId}`, {
        method,
        token: admin.token,
        body: method === "DELETE" ? undefined : { action: "FAKE" }
      });
      assert.equal(res.status, 403, `${method} audit log must return 403, got ${res.status}`);
    }
    const check = await req("/api/admin/audit-logs?action=AUDIT_TAMPER_ATTEMPT&limit=5", { token: admin.token });
    assert.equal(check.status, 200);
    assert.ok((check.json?.items || []).length > 0, "Expected AUDIT_TAMPER_ATTEMPT logged");
    assert.equal(check.json.items[0].severity, "CRITICAL", "Tamper attempt must be CRITICAL severity");
  });

  // 18. CSV export returns safe text/csv and records AUDIT_LOG_EXPORT
  await test("GET /api/admin/audit-logs/export returns text/csv and logs AUDIT_LOG_EXPORT", async () => {
    const exp = await req("/api/admin/audit-logs/export?limit=10", { token: admin.token });
    assert.equal(exp.status, 200, `Export expected 200, got ${exp.status}`);
    const ct = String(exp.headers.get("content-type") || "");
    assert.ok(ct.includes("text/csv"), `Expected text/csv content-type, got ${ct}`);
    assertNoStore(exp, "/api/admin/audit-logs/export");
    assert.ok(String(exp.json?.raw || "").includes("Action"), "CSV header missing Action column");

    const check = await req("/api/admin/audit-logs?action=AUDIT_LOG_EXPORT&limit=5", { token: admin.token });
    assert.equal(check.status, 200);
    assert.ok((check.json?.items || []).length > 0, "Expected AUDIT_LOG_EXPORT logged");
  });

  // 19. Failed login & admin login are audited without leaking secrets
  await test("Failed login records ADMIN_LOGIN_FAILED and admin login records ADMIN_LOGIN", async () => {
    const bad = await req("/api/auth/login", {
      method: "POST",
      body: { identifier: "admin@chaipecharcha.in", password: "WrongPassword#999" }
    });
    assert.ok([401, 423, 429].includes(bad.status), `Expected 401/423/429 for wrong password, got ${bad.status}`);

    const checkLogin = await req("/api/admin/audit-logs?action=ADMIN_LOGIN&limit=5", { token: admin.token });
    assert.equal(checkLogin.status, 200);
    assert.ok((checkLogin.json?.items || []).length > 0, "Expected ADMIN_LOGIN logged");

    const checkFail = await req("/api/admin/audit-logs?action=ADMIN_LOGIN_FAILED&limit=5", { token: admin.token });
    assert.equal(checkFail.status, 200);
    assert.ok((checkFail.json?.items || []).length > 0, "Expected ADMIN_LOGIN_FAILED logged");
    assert.equal(
      JSON.stringify(checkFail.json.items).includes("WrongPassword#999"),
      false,
      "Failed login audit log must never store attempted password!"
    );
  });

  // Clean up test login sessions
  await req("/api/auth/logout", { method: "POST", token: rahul.token });
  await req("/api/auth/logout", { method: "POST", token: ananya.token });
  await req("/api/auth/logout", { method: "POST", token: supportAgent.token });
  await req("/api/auth/logout", { method: "POST", token: admin.token });

  console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Test runner crashed:", err);
  process.exit(1);
});
