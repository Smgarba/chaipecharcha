import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, LogIn } from "lucide-react";
import { BrandLogo } from "../components/BrandLogo.jsx";
import { LanguageSelector } from "../components/LanguageSelector.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function IppLoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      navigate("/ipp/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(identifier.trim(), password);
      navigate("/ipp/dashboard", { replace: true });
    } catch (err) {
      setError(err?.message || "Invalid login credentials.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-4 py-12 dark:bg-stone-950">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between">
          <Link to="/influencer-partnership" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline dark:text-amber-400">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
          <LanguageSelector />
        </div>

        <div className="mt-6 flex items-center gap-2.5">
          <BrandLogo className="h-8 w-8 text-amber-700 dark:text-amber-400" />
          <div>
            <h1 className="font-display text-xl font-bold text-stone-950 dark:text-white">IPP Partner Login</h1>
            <p className="text-xs text-stone-600 dark:text-stone-400">Chai Pe Charcha Influencer Dashboard</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          )}
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
            Email or Username
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="creator@example.com"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-600 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-600 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-800 disabled:opacity-60 dark:bg-amber-500 dark:text-stone-950"
          >
            <LogIn className="h-4 w-4" />
            <span>{busy ? "Signing in..." : "Open Partner Dashboard"}</span>
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-stone-600 dark:text-stone-400">
          Abhi partner nahi ho?{" "}
          <Link to="/ipp/apply" className="font-bold text-amber-800 underline dark:text-amber-400">
            Apply Now
          </Link>
        </p>
      </div>
    </div>
  );
}

export { IppLoginPage };
