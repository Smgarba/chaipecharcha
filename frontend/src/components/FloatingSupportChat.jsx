import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Bot,
  Clock,
  HelpCircle,
  History,
  Lock,
  MessageCircleQuestion,
  RefreshCw,
  Send,
  Tag,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest, getAuthToken, getSocket } from "../services/api.js";

const SUPPORT_PHONE_STORAGE_KEY = "chuskify_support_phone_v1";
const SUPPORT_ACTIVE_TICKET_KEY = "chuskify_support_active_ticket_v1";
const SUPPORT_UPDATED_EVENT = "cpc:support-updated";

const FAQS = [
  {
    q: "What are the late-night delivery hours in Indore?",
    a: "Kitchen runs nightly from 10:00 PM to 4:00 AM across Vijay Nagar, Bhawarkuan, Sarafa, Palasia, LIG, and Geeta Bhawan. When paused, you can schedule an advance slot."
  },
  {
    q: "How do Wallet Coins, WhatsApp Verification & the 50-Coin Order Limit work?",
    a: "Verify your mobile via WhatsApp after signing up to earn 10 bonus Wallet Coins (1 Coin = ₹1). You can redeem up to 50 Wallet Coins per order, plus earn 40 Coins when 2 friends join with your referral link. Suspicious/fake mobile verification attempts carry a -1 Coin penalty."
  },
  {
    q: "What happens if I cancel a Cash on Delivery (COD) order?",
    a: "Cancelling a COD order deducts a 10% cancellation fee into your Tapri Wallet (even if negative), which settles on your next order. After 2 COD cancellations, COD is disabled until you complete 2 prepaid UPI orders."
  },
  {
    q: "Can promo coupons be reused on another account or phone number?",
    a: "Single-use coupons are locked to both your @chuskify.live account and 10-digit mobile number so each customer gets fair 1-time access."
  },
  {
    q: "How do Charcha Hub Open Loops, Projects & Challenges work?",
    a: "Create a free @chuskify.live ID to share Tapri Stories, post 300-char ideas in Idea Arena, contribute step-by-step updates to Open Loops, launch Projects or Challenges, and lock versioned Ownership Agreements."
  }
];

const CUSTOMER_SUPPORT_TEMPLATES = [
  {
    label: "Order Status / ETA",
    subject: "Order Delivery Status & ETA Check",
    message: "Hi team, please share the live kitchen/delivery ETA for my order."
  },
  {
    label: "UTR / Payment Issue",
    subject: "UPI / UTR Payment Verification Help",
    message: "I completed the UPI payment and need help verifying my UTR number."
  },
  {
    label: "Cancel / Coin Refund",
    subject: "Order Cancellation & Wallet Coins Refund",
    message: "I want to cancel my order / check my refunded Tapri Wallet Coins."
  },
  {
    label: "Missing / Wrong Item",
    subject: "Missing or Incorrect Item in Order",
    message: "An item in my delivered order was missing or needs replacement."
  },
  {
    label: "Bulk Hostel Order",
    subject: "Late-Night Hostel Squad Bulk Order",
    message: "Hi, we want to place a late-night group chai & snacks order for our hostel."
  }
];

const CUSTOMER_QUICK_REPLIES = [
  "Please share rider ETA",
  "Re-submitted correct UTR",
  "Switch order to COD please",
  "Thanks, issue resolved!"
];

function cleanPhoneNumber(val) {
  return String(val || "").replace(/\D/g, "");
}

function formatChatTime(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "short"
    });
  } catch {
    return "";
  }
}

function sortTicketsNewestFirst(list) {
  return [...(Array.isArray(list) ? list : [])].sort((a, b) => {
    const ta = new Date(a?.updatedAt || a?.createdAt || 0).getTime();
    const tb = new Date(b?.updatedAt || b?.createdAt || 0).getTime();
    return tb - ta;
  });
}

function readSavedSupportPhone() {
  try {
    return localStorage.getItem(SUPPORT_PHONE_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function saveSupportPhone(phone) {
  try {
    const cleaned = cleanPhoneNumber(phone);
    if (cleaned.length >= 10) {
      localStorage.setItem(SUPPORT_PHONE_STORAGE_KEY, cleaned.slice(-10));
    }
  } catch {
    // ignore storage errors
  }
}

function readActiveTicketId() {
  try {
    return localStorage.getItem(SUPPORT_ACTIVE_TICKET_KEY) || null;
  } catch {
    return null;
  }
}

function saveActiveTicketId(ticketId) {
  try {
    if (ticketId) {
      localStorage.setItem(SUPPORT_ACTIVE_TICKET_KEY, String(ticketId));
    } else {
      localStorage.removeItem(SUPPORT_ACTIVE_TICKET_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function emitSupportUpdated(detail = {}) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SUPPORT_UPDATED_EVENT, { detail }));
  }
}

function openLiveSupport(tab = "chat", extra = {}) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("cpc:open-support", { detail: { tab, ...extra } }));
  }
}

async function fetchCustomerSupportTickets(user, rawPhone) {
  const cleaned = cleanPhoneNumber(rawPhone || "");
  const phoneKey = cleaned.length >= 10 ? cleaned.slice(-10) : "";
  if (!user && phoneKey.length < 10) {
    return { tickets: [], skipped: true };
  }
  const params = new URLSearchParams({ scope: "mine" });
  if (phoneKey.length === 10) {
    params.set("phone", phoneKey);
  }
  const res = await apiRequest(`/api/support/tickets?${params.toString()}`, {
    cache: "no-store"
  });
  return { tickets: sortTicketsNewestFirst(res.tickets), skipped: false };
}

function FloatingSupportChat() {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("chat");
  const [faqQuery, setFaqQuery] = useState("");
  const [tickets, setTickets] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [myOrders, setMyOrders] = useState([]);
  const [selectedId, setSelectedIdState] = useState(() => readActiveTicketId());
  const [phoneLookup, setPhoneLookup] = useState(() => readSavedSupportPhone());
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [subject, setSubject] = useState("");
  const [firstMessage, setFirstMessage] = useState("");
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const messagesEndRef = useRef(null);
  const phoneLookupRef = useRef(phoneLookup);
  const isAdminRoute = location.pathname.startsWith("/admin");

  useEffect(() => {
    phoneLookupRef.current = phoneLookup;
  }, [phoneLookup]);

  const setSelectedId = useCallback((updater) => {
    setSelectedIdState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveActiveTicketId(next);
      return next;
    });
  }, []);

  const effectivePhone = useMemo(
    () => cleanPhoneNumber(user?.phone || phoneLookup),
    [user?.phone, phoneLookup]
  );

  useEffect(() => {
    const userPhone = cleanPhoneNumber(user?.phone);
    if (userPhone.length >= 10) {
      const last10 = userPhone.slice(-10);
      setPhoneLookup((prev) => (prev ? prev : last10));
      saveSupportPhone(last10);
    }
  }, [user?.phone]);

  const belongsToCurrentCustomer = useCallback(
    (ticket) => {
      if (!ticket) return false;
      const ticketPhone = cleanPhoneNumber(ticket.customerPhone);
      const ticketEmail = String(ticket.customerEmail || "").trim().toLowerCase();
      if (user) {
        const userPhone = cleanPhoneNumber(user.phone);
        const userEmail = String(user.email || "").trim().toLowerCase();
        return Boolean(
          (ticket.userId && ticket.userId === user.id) ||
            (userPhone.length >= 10 && ticketPhone.endsWith(userPhone.slice(-10))) ||
            (userEmail && ticketEmail === userEmail) ||
            (!ticket.userId && effectivePhone.length >= 10 && ticketPhone.endsWith(effectivePhone.slice(-10)))
        );
      }
      if (effectivePhone.length >= 10) {
        return ticketPhone.endsWith(effectivePhone.slice(-10));
      }
      return false;
    },
    [user, effectivePhone]
  );

  const loadTickets = useCallback(
    async (phoneOverride, { autoSelectLatest = false } = {}) => {
      const candidatePhone = phoneOverride !== undefined ? phoneOverride : phoneLookupRef.current || user?.phone || "";
      const cleaned = cleanPhoneNumber(candidatePhone);
      if (!user && cleaned.length < 10) {
        setTickets([]);
        setHistoryError("");
        return;
      }
      setLoadingHistory(true);
      setHistoryError("");
      try {
        const { tickets: sorted } = await fetchCustomerSupportTickets(user, cleaned);
        setTickets(sorted);
        if (cleaned.length >= 10) {
          saveSupportPhone(cleaned);
        }
        setSelectedId((prev) => {
          if (prev && sorted.some((t) => t.id === prev)) return prev;
          if (autoSelectLatest && sorted.length > 0) {
            const openOne = sorted.find((t) => t.status !== "Resolved") || sorted[0];
            return openOne.id;
          }
          return null;
        });
      } catch (err) {
        setHistoryError(err instanceof Error ? err.message : "Could not load support history.");
      } finally {
        setLoadingHistory(false);
      }
    },
    [user, setSelectedId]
  );

  const loadOrders = useCallback(async () => {
    if (!user) {
      setMyOrders([]);
      return;
    }
    try {
      const res = await apiRequest("/api/orders/mine");
      setMyOrders(res.orders || []);
    } catch {
      // ignore order quick-picker fetch failure
    }
  }, [user]);

  // Load persisted tickets on mount / refresh after auth resolves
  useEffect(() => {
    if (authLoading || isAdminRoute) return;
    loadTickets(undefined, { autoSelectLatest: true });
    loadOrders();
  }, [authLoading, user?.id, isAdminRoute, loadTickets, loadOrders]);

  // Listen to real-time ticket updates even while chat popup is minimized
  useEffect(() => {
    if (authLoading || isAdminRoute) return;
    const socket = getSocket();
    const onTicketUpdate = (payload) => {
      const incoming = payload?.ticket;
      if (!incoming || !belongsToCurrentCustomer(incoming)) return;
      setTickets((prev) => {
        const exists = prev.some((t) => t.id === incoming.id);
        const merged = exists
          ? prev.map((t) => (t.id === incoming.id ? incoming : t))
          : [incoming, ...prev];
        return sortTicketsNewestFirst(merged);
      });
      const lastMsg = incoming.messages?.[incoming.messages.length - 1];
      if (!open && lastMsg && lastMsg.sender !== "customer") {
        setUnreadCount((c) => c + 1);
      }
    };
    const joinTickets = () => {
      const token = getAuthToken();
      for (const t of tickets) {
        if (t?.id) {
          socket.emit("join:ticket", {
            ticketId: t.id,
            phone: effectivePhone || t.customerPhone || "",
            ...(token ? { token } : {})
          });
        }
      }
    };
    if (socket.connected) joinTickets();
    socket.on("connect", joinTickets);
    socket.on("support:message", onTicketUpdate);
    socket.on("support:ticket_created", onTicketUpdate);
    return () => {
      socket.off("connect", joinTickets);
      socket.off("support:message", onTicketUpdate);
      socket.off("support:ticket_created", onTicketUpdate);
    };
  }, [authLoading, isAdminRoute, belongsToCurrentCustomer, open, tickets, effectivePhone]);

  // Refresh history when opened and clear unread count
  useEffect(() => {
    if (authLoading || !open || isAdminRoute) return;
    setUnreadCount(0);
    loadTickets(undefined, { autoSelectLatest: false });
    loadOrders();
  }, [authLoading, open, isAdminRoute, loadTickets, loadOrders]);

  // External open/close/sync events (from Help & Support section, footer, mobile menu)
  useEffect(() => {
    const onCloseSupport = () => setOpen(false);
    const onOpenSupport = (event) => {
      const nextTab = event?.detail?.tab;
      if (nextTab === "faq" || nextTab === "chat" || nextTab === "history") {
        setTab(nextTab);
      }
      if (event?.detail?.phone) {
        const cleaned = cleanPhoneNumber(event.detail.phone).slice(-10);
        if (cleaned.length === 10) {
          setPhoneLookup(cleaned);
          phoneLookupRef.current = cleaned;
          saveSupportPhone(cleaned);
          loadTickets(cleaned, { autoSelectLatest: !event?.detail?.ticketId });
        }
      }
      if (event?.detail?.ticketId) {
        setSelectedId(event.detail.ticketId);
        setTab("chat");
      }
      setOpen(true);
      setUnreadCount(0);
    };
    const onSupportUpdated = (event) => {
      const incoming = event?.detail?.ticket;
      if (incoming && incoming.id) {
        const phone = cleanPhoneNumber(incoming.customerPhone);
        if (phone.length >= 10) {
          const last10 = phone.slice(-10);
          setPhoneLookup(last10);
          phoneLookupRef.current = last10;
          saveSupportPhone(last10);
        }
        setTickets((prev) =>
          sortTicketsNewestFirst([incoming, ...prev.filter((t) => t.id !== incoming.id)])
        );
        return;
      }
      const nextPhone = event?.detail?.phone;
      if (nextPhone) {
        const cleaned = cleanPhoneNumber(nextPhone).slice(-10);
        if (cleaned.length === 10) {
          setPhoneLookup(cleaned);
          phoneLookupRef.current = cleaned;
          saveSupportPhone(cleaned);
          loadTickets(cleaned, { autoSelectLatest: false });
          return;
        }
      }
      loadTickets(undefined, { autoSelectLatest: false });
    };
    window.addEventListener("cpc:close-support", onCloseSupport);
    window.addEventListener("cpc:open-support", onOpenSupport);
    window.addEventListener(SUPPORT_UPDATED_EVENT, onSupportUpdated);
    return () => {
      window.removeEventListener("cpc:close-support", onCloseSupport);
      window.removeEventListener("cpc:open-support", onOpenSupport);
      window.removeEventListener(SUPPORT_UPDATED_EVENT, onSupportUpdated);
    };
  }, [loadTickets, setSelectedId]);

  const activeTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) || null,
    [tickets, selectedId]
  );

  // Auto-scroll to newest message
  useEffect(() => {
    if (!open || tab !== "chat" || !activeTicket) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [open, tab, activeTicket?.id, activeTicket?.messages?.length]);

  if (isAdminRoute) {
    return null;
  }

  const isClosed = activeTicket?.status === "Resolved";

  const handleOrderSelect = (ordId) => {
    setSelectedOrderId(ordId);
    const picked = myOrders.find((o) => o.orderNumber === ordId || o.id === ordId);
    if (picked) {
      setSubject(`Order ${picked.orderNumber} (${picked.status}) — ₹${picked.totalAmount}`);
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setError("");
    const phoneToUse = cleanPhoneNumber(user?.phone || phoneLookup);
    if (phoneToUse.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setSending(true);
    try {
      const res = await apiRequest("/api/support/tickets", {
        method: "POST",
        body: JSON.stringify({
          customerName: user?.fullName || "Guest Customer",
          customerPhone: phoneToUse,
          orderId: selectedOrderId || void 0,
          subject,
          message: firstMessage
        })
      });
      const normalizedPhone = phoneToUse.slice(-10);
      setPhoneLookup(normalizedPhone);
      phoneLookupRef.current = normalizedPhone;
      saveSupportPhone(normalizedPhone);
      setTickets((prev) => sortTicketsNewestFirst([res.ticket, ...prev.filter((t) => t.id !== res.ticket.id)]));
      setSelectedId(res.ticket.id);
      emitSupportUpdated({ ticket: res.ticket, phone: normalizedPhone });
      setSubject("");
      setFirstMessage("");
      setSelectedOrderId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start support chat");
    } finally {
      setSending(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim() || isClosed || sending) return;
    setError("");
    setSending(true);
    try {
      const res = await apiRequest(`/api/support/tickets/${activeTicket.id}/messages`, {
        method: "POST",
        body: JSON.stringify({
          text: replyText.trim(),
          asAdmin: false,
          customerPhone: effectivePhone || activeTicket.customerPhone
        })
      });
      setTickets((prev) =>
        sortTicketsNewestFirst(prev.map((t) => (t.id === res.ticket.id ? res.ticket : t)))
      );
      emitSupportUpdated({ ticket: res.ticket });
      setReplyText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reply");
    } finally {
      setSending(false);
    }
  };

  const filteredFaqs = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(faqQuery.toLowerCase()) ||
      f.a.toLowerCase().includes(faqQuery.toLowerCase())
  );

  return (
    <div className={`fixed right-3 bottom-20 lg:right-6 lg:bottom-6 ${open ? "z-50" : "z-30"}`}>
      {!open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setUnreadCount(0);
          }}
          aria-label="Open Support & FAQ"
          className="relative inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-b-4 border-stone-950 bg-stone-900 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-amber-800 sm:px-4 sm:py-3 dark:border-amber-700 dark:bg-amber-500 dark:text-stone-950"
        >
          <MessageCircleQuestion className="h-4 w-4" />
          <span className="hidden sm:inline">Support &amp; FAQ</span>
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-bold text-white shadow">
              {unreadCount}
            </span>
          )}
        </button>
      ) : (
        <div className="flex h-[min(520px,76vh)] w-[calc(100vw-24px)] max-w-[395px] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-[#FAF7F2] shadow-2xl dark:border-stone-800 dark:bg-stone-900">
          {/* Classic Header */}
          <div className="flex items-center justify-between border-b border-stone-200 bg-stone-900 px-4 py-3 text-white dark:border-stone-800">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold">
                <span>Tapri Live Help Desk</span>
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" title="Live connected" />
              </p>
              <p className="text-[11px] text-stone-300">Live support replies &amp; full chat history</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => loadTickets(undefined, { autoSelectLatest: false })}
                aria-label="Refresh chat history"
                title="Refresh chat history"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-stone-300 hover:bg-stone-800 hover:text-white"
              >
                <RefreshCw className={`h-4 w-4 ${loadingHistory ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Support"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-stone-300 hover:bg-stone-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* 3 Clean Tabs: Live Chat | History | FAQs */}
          <div className="flex border-b border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
            <button
              type="button"
              onClick={() => setTab("chat")}
              className={`flex-1 cursor-pointer py-2.5 text-xs font-semibold transition ${
                tab === "chat"
                  ? "border-b-2 border-amber-700 text-amber-800 dark:border-amber-400 dark:text-amber-400"
                  : "text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
              }`}
            >
              Live Chat
            </button>
            <button
              type="button"
              onClick={() => setTab("history")}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1 py-2.5 text-xs font-semibold transition ${
                tab === "history"
                  ? "border-b-2 border-amber-700 text-amber-800 dark:border-amber-400 dark:text-amber-400"
                  : "text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>History ({tickets.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("faq")}
              className={`flex-1 cursor-pointer py-2.5 text-xs font-semibold transition ${
                tab === "faq"
                  ? "border-b-2 border-amber-700 text-amber-800 dark:border-amber-400 dark:text-amber-400"
                  : "text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
              }`}
            >
              FAQs
            </button>
          </div>

          {tab === "faq" ? (
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <input
                type="search"
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Search delivery hours, wallet, COD..."
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
              />
              {filteredFaqs.map((f, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-950"
                >
                  <p className="flex items-start gap-1.5 text-xs font-bold text-stone-900 dark:text-stone-100">
                    <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    {f.q}
                  </p>
                  <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">{f.a}</p>
                </div>
              ))}
            </div>
          ) : tab === "history" ? (
            <div className="flex flex-1 flex-col overflow-hidden p-3">
              {!user && (
                <div className="mb-2.5 flex gap-2">
                  <input
                    type="tel"
                    value={phoneLookup}
                    onChange={(e) => setPhoneLookup(e.target.value)}
                    placeholder="Enter 10-digit phone to load history"
                    className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                  />
                  <button
                    type="button"
                    onClick={() => loadTickets(phoneLookup, { autoSelectLatest: false })}
                    className="cursor-pointer rounded-lg border border-amber-600 bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    Load
                  </button>
                </div>
              )}

              {historyError && (
                <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700 dark:bg-red-950/50 dark:text-red-200">
                  <span className="truncate">{historyError}</span>
                  <button
                    type="button"
                    onClick={() => loadTickets(undefined, { autoSelectLatest: false })}
                    className="shrink-0 cursor-pointer font-bold underline"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
                {loadingHistory ? (
                  <p className="py-10 text-center text-xs text-stone-500">Loading chat history...</p>
                ) : tickets.length === 0 ? (
                  <div className="rounded-xl border border-stone-200 bg-white p-6 text-center dark:border-stone-800 dark:bg-stone-950">
                    <History className="mx-auto h-6 w-6 text-stone-400" />
                    <p className="mt-2 text-xs font-semibold text-stone-700 dark:text-stone-200">
                      No previous chats found
                    </p>
                    <p className="mt-1 text-[11px] text-stone-500">
                      {user
                        ? "Start a live support chat anytime and your history will save here."
                        : "Enter the 10-digit phone number used for your ticket to load past chats."}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(null);
                        setTab("chat");
                      }}
                      className="mt-3 cursor-pointer rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                      Start New Chat
                    </button>
                  </div>
                ) : (
                  tickets.map((tkt) => {
                    const lastMsg = tkt.messages?.[tkt.messages.length - 1];
                    const closed = tkt.status === "Resolved";
                    return (
                      <button
                        key={tkt.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(tkt.id);
                          setTab("chat");
                        }}
                        className={`w-full cursor-pointer rounded-xl border p-3 text-left transition ${
                          selectedId === tkt.id
                            ? "border-amber-600 bg-amber-50/70 dark:border-amber-500 dark:bg-amber-950/30"
                            : "border-stone-200 bg-white hover:border-amber-400 dark:border-stone-800 dark:bg-stone-950"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-stone-900 dark:text-stone-100">
                            {tkt.ticketNumber}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              closed
                                ? "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                                : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            }`}
                          >
                            {closed ? "Closed" : "Open"}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-semibold text-stone-800 dark:text-stone-100">
                          {tkt.subject}
                        </p>
                        {lastMsg && (
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-stone-500 dark:text-stone-400">
                            {lastMsg.sender === "customer" ? "You: " : `${lastMsg.senderName || "Support"}: `}
                            {lastMsg.text}
                          </p>
                        )}
                        <div className="mt-1.5 flex items-center justify-between text-[10px] text-stone-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatChatTime(tkt.updatedAt || tkt.createdAt)}
                          </span>
                          <span>{tkt.messages?.length || 0} msgs</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col overflow-hidden p-3">
              {error && (
                <div className="mb-2 rounded bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700 dark:bg-red-950/50 dark:text-red-200">
                  {error}
                </div>
              )}

              {activeTicket ? (
                <>
                  <div className="mb-2 flex items-center justify-between gap-2 border-b border-stone-200 pb-2 text-xs dark:border-stone-800">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                          {activeTicket.ticketNumber}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            isClosed
                              ? "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          }`}
                        >
                          {isClosed ? "Closed" : "Live"}
                        </span>
                      </div>
                      <p className="truncate text-[10px] text-stone-500 dark:text-stone-400">
                        {activeTicket.assignedAgentName
                          ? `Agent: ${activeTicket.assignedAgentName} · `
                          : ""}
                        {activeTicket.subject}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTab("history")}
                        className="cursor-pointer text-[11px] font-semibold text-stone-600 underline dark:text-stone-300"
                      >
                        History
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedId(null)}
                        className="cursor-pointer text-[11px] font-semibold text-amber-700 underline dark:text-amber-400"
                      >
                        New
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                    {activeTicket.messages.map((m) => {
                      const isCustomer = m.sender === "customer";
                      return (
                        <div
                          key={m.id}
                          className={`max-w-[86%] rounded-xl px-3 py-2 text-xs ${
                            isCustomer
                              ? "ml-auto bg-amber-700 text-white"
                              : "border border-emerald-200 bg-emerald-50/70 text-stone-800 dark:border-emerald-800/70 dark:bg-stone-800 dark:text-stone-100"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                            <span className="font-semibold">
                              {isCustomer ? "You" : `${m.senderName || "Support Team"}`}
                            </span>
                            <span>{formatChatTime(m.at)}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap leading-relaxed">{m.text}</p>
                          {m.couponCode && (
                            <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-900">
                              <Tag className="h-3 w-3" />
                              Coupon Issued: {m.couponCode}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {isClosed ? (
                    <div className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-stone-100 px-3 py-2 text-[11px] font-semibold text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
                      <Lock className="h-3.5 w-3.5" />
                      This chat is resolved. Tap &ldquo;New&rdquo; to start another chat.
                    </div>
                  ) : (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex flex-wrap gap-1">
                        {CUSTOMER_QUICK_REPLIES.map((qr) => (
                          <button
                            key={qr}
                            type="button"
                            onClick={() => setReplyText(qr)}
                            className="cursor-pointer rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                      <form onSubmit={handleSendReply} className="flex gap-2">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write a message..."
                          className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
                        />
                        <button
                          type="submit"
                          disabled={sending || !replyText.trim()}
                          className="cursor-pointer rounded-lg bg-stone-900 px-3 py-1.5 text-white disabled:opacity-50 dark:bg-amber-500 dark:text-stone-950"
                          aria-label="Send Message"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  )}
                </>
              ) : (
                <form onSubmit={handleCreateTicket} className="space-y-2.5 overflow-y-auto pr-0.5">
                  {/* Friendly Chatbot Greeting */}
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] text-stone-700 dark:border-amber-900/60 dark:bg-stone-950 dark:text-stone-300">
                    <Bot className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                    <div>
                      <p className="font-semibold text-stone-900 dark:text-stone-100">
                        Namaste! How can we help tonight?
                      </p>
                      <p className="mt-0.5 text-[10px] text-stone-600 dark:text-stone-400">
                        Pick a quick topic below or send a message — our team replies live right here and saves your full chat history.
                      </p>
                    </div>
                  </div>

                  {!user && (
                    <div className="flex gap-2">
                      <input
                        type="tel"
                        required
                        value={phoneLookup}
                        onChange={(e) => setPhoneLookup(e.target.value)}
                        placeholder="Your 10-digit phone"
                        className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          loadTickets(phoneLookup, { autoSelectLatest: true });
                          loadOrders();
                        }}
                        className="cursor-pointer rounded-lg border border-stone-300 px-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-100 dark:hover:bg-stone-800"
                      >
                        Load History
                      </button>
                    </div>
                  )}

                  {tickets.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTab("history")}
                      className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-2 text-left text-[11px] font-semibold text-stone-700 hover:border-amber-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <History className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                        View {tickets.length} previous {tickets.length === 1 ? "conversation" : "conversations"}
                      </span>
                      <span className="text-amber-700 dark:text-amber-400">Open →</span>
                    </button>
                  )}

                  {myOrders.length > 0 && (
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                        Select Your Order (Quick Suggestion)
                      </label>
                      <select
                        value={selectedOrderId}
                        onChange={(e) => handleOrderSelect(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                      >
                        <option value="">General query (no specific order)</option>
                        {myOrders.map((ord) => (
                          <option key={ord.id} value={ord.orderNumber}>
                            {ord.orderNumber} · {ord.items.map((i) => `${i.qty}× ${i.name}`).join(", ").slice(0, 28)} · ₹{ord.totalAmount} ({ord.status})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                      Quick Issue Templates (1-Tap Fill)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {CUSTOMER_SUPPORT_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() => {
                            const ordPrefix = selectedOrderId ? `${selectedOrderId} — ` : "";
                            setSubject(`${ordPrefix}${tpl.subject}`);
                            setFirstMessage(
                              selectedOrderId
                                ? `${tpl.message} (Order: ${selectedOrderId})`
                                : tpl.message
                            );
                          }}
                          className="cursor-pointer rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Topic or Order ID (e.g. #ITN-2041)"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
                  />
                  <textarea
                    required
                    rows={3}
                    value={firstMessage}
                    onChange={(e) => setFirstMessage(e.target.value)}
                    placeholder="How can our support team help you?"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
                  />
                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full cursor-pointer rounded-lg bg-amber-700 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                  >
                    {sending ? "Starting Chat..." : "Start Live Support Chat"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export {
  FAQS,
  FloatingSupportChat,
  SUPPORT_ACTIVE_TICKET_KEY,
  SUPPORT_PHONE_STORAGE_KEY,
  SUPPORT_UPDATED_EVENT,
  cleanPhoneNumber,
  emitSupportUpdated,
  fetchCustomerSupportTickets,
  formatChatTime,
  openLiveSupport,
  readActiveTicketId,
  readSavedSupportPhone,
  saveActiveTicketId,
  saveSupportPhone,
  sortTicketsNewestFirst
};
