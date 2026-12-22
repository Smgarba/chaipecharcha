import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ShieldAlert, Snowflake } from "lucide-react";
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
      <div className="flex min-h-[75vh] items-center justify-center bg-[#06231C] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-amber-200/20 bg-white p-8 text-center shadow-2xl dark:bg-[#0B1714]">
          <div className="mb-5 flex justify-center">
            <ChuskifyWordmark className="h-9 w-auto" />
          </div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Signed in as {user.role}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {user.fullName}
          </h1>
          <button
            type="button"
            onClick={() => navigate("/admin")}
            className="chuskify-btn-3d mt-6 min-h-[44px] w-full rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Enter Admin Operations &amp; KDS
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[84vh] items-center justify-center overflow-hidden bg-[#041812] px-4 py-12">
      <SeoHead
        title="Admin & Staff Sign In | Chuskify"
        description="Operations portal login for Chuskify staff."
        canonicalPath="/admin/login"
        noIndex
      />
      <div className="relative z-10 grid w-full max-w-[820px] overflow-hidden rounded-[28px] border border-amber-200/25 bg-white shadow-[0_28px_80px_-16px_rgba(0,0,0,0.65)] md:grid-cols-[330px_1fr] dark:border-emerald-800/40 dark:bg-[#0B1714]">
        <div className="relative hidden overflow-hidden bg-[#06231C] p-6 text-white md:flex md:flex-col md:justify-between">
          <img
            src="/assets/chuskify/christmas-auth-3d.jpg"
            alt="Chuskify Christmas"
            className="absolute inset-0 h-full w-full object-cover object-center"
            draggable="false"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#041812]/90 via-[#041812]/25 to-[#041812]/95"
          />
          <div className="relative z-10">
            <ChuskifyWordmark variant="dark" className="h-8 w-auto" />
            <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-amber-200">
              <Snowflake className="h-3.5 w-3.5 text-emerald-300" />
              <span>Operations Portal</span>
            </div>
          </div>
          <p className="relative z-10 text-xs leading-relaxed text-emerald-50/90">
            Database-verified access for Chuskify Admin, Kitchen, Chef, Support, and Delivery Operations teams.
          </p>
        </div>

        <div className="p-7 sm:p-9">
          <div className="mb-5 flex justify-center md:hidden">
            <ChuskifyWordmark className="h-8 w-auto" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Staff &amp; Admin Sign In
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-stone-400">
            Authorized roles only: Admin, Owner, Manager, Kitchen, Chef, Support Agent, and Accountant.
          </p>

          {user && !isAdmin && (
            <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <span>
                Signed in as <strong>{user.email}</strong> (customer). Sign out to switch to a staff account.
              </span>
              <button type="button" onClick={() => logout()} className="shrink-0 font-semibold underline">
                Sign Out
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                Staff Email or @chuskify.live ID
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@chuskify.live"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/90 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-900/50 dark:bg-stone-950 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-stone-300">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter staff password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/90 py-2.5 pr-10 pl-10 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-900/50 dark:bg-stone-950 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-stone-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="chuskify-btn-3d min-h-[46px] w-full rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {busy ? "Verifying Role..." : "Sign In to Operations"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export { AdminLogin };
