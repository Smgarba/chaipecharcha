import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, ShieldAlert } from "lucide-react";
import { SeoHead } from "../components/SeoHead.jsx";
import { useAuth } from "../context/AuthContext.jsx";
function AdminLogin() {
  const { user, isAdmin, login, logout } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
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
    return <div className="flex min-h-[70vh] items-center justify-center bg-[#FAF7F2] px-4 dark:bg-stone-950">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 text-center dark:border-stone-800 dark:bg-stone-900">
          <p className="font-mono text-xs text-emerald-700">Authenticated as {user.role}</p>
          <h1 className="mt-1 font-display text-2xl font-bold">{user.fullName}</h1>
          <button
      type="button"
      onClick={() => navigate("/admin")}
      className="mt-4 w-full rounded-xl bg-amber-700 py-2.5 text-sm font-semibold text-white"
    >
            Enter Admin Operations &amp; KDS
          </button>
        </div>
      </div>;
  }
  return <div className="flex min-h-[75vh] items-center justify-center bg-[#FAF7F2] px-4 dark:bg-stone-950">
      <SeoHead
    title="Admin & Staff Sign In | Chai Pe Charcha ITN"
    description="Operations portal login for Chai Pe Charcha ITN staff."
    canonicalPath="/admin/login"
    noIndex
  />
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400">
          <Lock className="h-5 w-5" />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider">DB-Gated Operations</span>
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold">ITN Staff &amp; Admin Sign In</h1>
        <p className="mt-1 text-xs text-stone-500">
          Only database-authorized staff roles (Admin, Owner, Manager, Kitchen, Chef, Support Agent, Accountant) may access operations.
        </p>

        {user && !isAdmin && <div className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <div>
              Signed in as <strong>{user.email}</strong> (role: customer). Sign out to switch to a staff account.
            </div>
            <button type="button" onClick={() => logout()} className="font-semibold underline">
              Sign Out
            </button>
          </div>}

        {error && <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold">Staff @chaipecharcha.in ID</label>
            <input
    type="text"
    required
    value={identifier}
    onChange={(e) => setIdentifier(e.target.value)}
    placeholder="admin@chaipecharcha.in"
    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
          </div>
          <div>
            <label className="block text-xs font-semibold">Password</label>
            <input
    type="password"
    required
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
  />
          </div>
          <button
    type="submit"
    disabled={busy}
    className="w-full rounded-xl bg-stone-900 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
  >
            {busy ? "Verifying Role..." : "Verify & Enter Operations"}
          </button>
        </form>
      </div>
    </div>;
}
export {
  AdminLogin
};
