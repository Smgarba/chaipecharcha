import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ShieldAlert, ShieldCheck } from "lucide-react";
import { ChuskifyWordmark } from "../components/BrandLogo.jsx";
import { SeoHead } from "../components/SeoHead.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function AdminLogin() {
  const { user, isAdmin, login, logout } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const logged = await login(identifier, password);
      if (logged.role === "customer") {
        setError("Access denied: Your account has a standard customer role in the database.");
      } else {
        navigate("/admin");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  if (user && isAdmin) {
    return (
      <div className="chuskify-admin flex min-h-screen items-center justify-center bg-[#09090B] px-4 py-12">
        <div className="w-full max-w-md rounded-xl border border-white/[0.08] bg-[#121216] p-8 text-center">
          <div className="mb-5 flex justify-center">
            <ChuskifyWordmark variant="dark" className="h-7 w-auto" />
          </div>
          <p className="font-mono text-[11px] font-medium tracking-wider text-[#D4AF37] uppercase">
            Signed in as {user.role}
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold text-[#F5F0E6]">
            {user.fullName}
          </h1>
          <button
            type="button"
            onClick={() => navigate("/admin")}
            className="mt-6 min-h-[42px] w-full cursor-pointer rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] transition hover:bg-[#E2BF52]"
          >
            Enter Admin Console
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="chuskify-admin relative flex min-h-screen items-center justify-center bg-[#09090B] px-4 py-12">
      <SeoHead
        title="Admin & Staff Sign In | Chuskify"
        description="Operations portal login for Chuskify staff."
        canonicalPath="/admin/login"
        noIndex
      />
      <div className="relative z-10 grid w-full max-w-[820px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121216] md:grid-cols-[320px_1fr]">
        <div className="hidden border-r border-white/[0.08] bg-[#0F0F12] p-8 md:flex md:flex-col md:justify-between">
          <div>
            <ChuskifyWordmark variant="dark" className="h-6 w-auto" />
            <div className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Admin Operations Console</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#9A9AA4]">
              Centralized control for orders, kitchen dispatch, inventory, finance, analytics, customer support, and immutable audit logs.
            </p>
          </div>
          <div className="border-t border-white/[0.08] pt-4 text-[11px] text-[#7A7A86]">
            <p className="font-mono text-[#D5D5DC]">chuskify.live</p>
            <p className="mt-0.5">Role-verified staff access only</p>
          </div>
        </div>

        <div className="p-7 sm:p-9">
          <div className="mb-6 flex justify-center md:hidden">
            <ChuskifyWordmark variant="dark" className="h-6 w-auto" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F0E6]">
            Staff &amp; Admin Sign In
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#9A9AA4]">
            Authorized roles: Super Admin, Admin, Owner, Manager, Kitchen, Chef, Support Agent, and Accountant.
          </p>

          {user && !isAdmin && (
            <div className="mt-4 flex items-start justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <span>
                Signed in as <strong>{user.email}</strong> (customer). Sign out to switch to a staff account.
              </span>
              <button
                type="button"
                onClick={() => logout()}
                className="shrink-0 cursor-pointer font-semibold underline"
              >
                Sign Out
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#D5D5DC]">
                Staff Email or @chuskify.live ID
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6E78]" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@chuskify.live"
                  className="min-h-[42px] w-full rounded-lg border border-white/[0.12] bg-[#0B0B0E] py-2 pr-3.5 pl-10 text-sm text-[#F5F0E6] placeholder:text-[#6E6E78] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#D5D5DC]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6E78]" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter staff password"
                  className="min-h-[42px] w-full rounded-lg border border-white/[0.12] bg-[#0B0B0E] py-2 pr-10 pl-10 text-sm text-[#F5F0E6] placeholder:text-[#6E6E78] focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6E6E78] hover:text-[#F5F0E6]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] w-full cursor-pointer rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] transition hover:bg-[#E2BF52] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Verifying Role..." : "Sign In to Console"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export { AdminLogin };
