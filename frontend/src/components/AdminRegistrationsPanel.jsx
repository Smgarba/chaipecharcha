import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Plus,
  ShieldCheck,
  Trash2,
  X
} from "lucide-react";
import { apiRequest } from "../services/api.js";

const CATEGORIES = [
  "Udyam Registration",
  "FSSAI License",
  "GST Registration",
  "MSME Certificate",
  "Shop & Establishment",
  "Trademark",
  "ISO Certification",
  "Other Legal Document"
];

const EMPTY_FORM = {
  title: "",
  category: "Udyam Registration",
  registrationNumber: "",
  issuingAuthority: "Ministry of MSME, Govt. of India",
  issuedDate: "",
  validUntil: "",
  description: "",
  documentUrl: "",
  isVerified: true,
  isVisible: true,
  sortOrder: 1
};

export function AdminRegistrationsPanel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/api/admin/registrations");
      setItems(Array.isArray(res?.registrations) ? res.registrations : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load registrations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3200);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.title.trim()) {
      setError("Title is required (e.g., Udyam MSME Registration).");
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const res = await apiRequest(`/api/admin/registrations/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(form)
        });
        setItems(res.registrations || []);
        flash("Registration updated.");
      } else {
        const res = await apiRequest("/api/admin/registrations", {
          method: "POST",
          body: JSON.stringify(form)
        });
        setItems(res.registrations || []);
        flash("Registration added & linked on footer page (/registrations).");
      }
      setEditingId(null);
      setForm({ ...EMPTY_FORM, sortOrder: items.length + 2 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save registration");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || "",
      category: item.category || "Udyam Registration",
      registrationNumber: item.registrationNumber || "",
      issuingAuthority: item.issuingAuthority || "",
      issuedDate: item.issuedDate || "",
      validUntil: item.validUntil || "",
      description: item.description || "",
      documentUrl: item.documentUrl || "",
      isVerified: item.isVerified !== false,
      isVisible: item.isVisible !== false,
      sortOrder: Number(item.sortOrder || 1)
    });
  };

  const handleToggleVisible = async (item) => {
    setError("");
    try {
      const res = await apiRequest(`/api/admin/registrations/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isVisible: !item.isVisible })
      });
      setItems(res.registrations || []);
      flash(item.isVisible ? "Hidden from public page." : "Now visible on /registrations.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleDelete = async (item) => {
    setError("");
    try {
      const res = await apiRequest(`/api/admin/registrations/${item.id}`, {
        method: "DELETE"
      });
      setItems(res.registrations || []);
      if (editingId === item.id) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
      flash("Registration removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-stone-900 dark:text-white">
            <ShieldCheck className="h-6 w-6 text-emerald-600" />
            Trust, Udyam &amp; Legal Registrations
          </h1>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Add official documents (Udyam, FSSAI, GST, Shop &amp; Est.). Displayed via the dedicated footer link{" "}
            <a
              href="/registrations"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-700 underline dark:text-amber-400"
            >
              /registrations
            </a>{" "}
            (not directly on the homepage).
          </p>
        </div>
        <a
          href="/registrations"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
        >
          Preview Public Page <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
            {editingId ? <Edit3 className="h-4 w-4 text-amber-600" /> : <Plus className="h-4 w-4 text-emerald-600" />}
            {editingId ? "Edit Registration Record" : "Add New Registration / License"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Udyam MSME Registration"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">Registration / License No.</label>
            <input
              type="text"
              value={form.registrationNumber}
              onChange={(e) => setForm((f) => ({ ...f, registrationNumber: e.target.value }))}
              placeholder="e.g. UDYAM-MP-23-XXXXXXX"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 font-mono text-xs text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">Issuing Authority</label>
            <input
              type="text"
              value={form.issuingAuthority}
              onChange={(e) => setForm((f) => ({ ...f, issuingAuthority: e.target.value }))}
              placeholder="Ministry of MSME, Govt. of India"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">Issued Date</label>
            <input
              type="text"
              value={form.issuedDate}
              onChange={(e) => setForm((f) => ({ ...f, issuedDate: e.target.value }))}
              placeholder="e.g. 12 Jan 2026"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">Valid Until (optional)</label>
            <input
              type="text"
              value={form.validUntil}
              onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))}
              placeholder="e.g. Permanent / Mar 2028"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">
              Certificate / Verification Link (URL — shown as clickable button)
            </label>
            <input
              type="url"
              value={form.documentUrl}
              onChange={(e) => setForm((f) => ({ ...f, documentUrl: e.target.value }))}
              placeholder="https://udyamregistration.gov.in/... or Google Drive/PDF link"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">Short Note / Trust Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="e.g. Registered micro-enterprise operating under Indori Tea Night."
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-stone-700 dark:text-stone-300">
            <label className="inline-flex items-center gap-1.5 font-medium">
              <input
                type="checkbox"
                checked={form.isVerified}
                onChange={(e) => setForm((f) => ({ ...f, isVerified: e.target.checked }))}
                className="rounded border-stone-300"
              />
              Show Verified Badge
            </label>
            <label className="inline-flex items-center gap-1.5 font-medium">
              <input
                type="checkbox"
                checked={form.isVisible}
                onChange={(e) => setForm((f) => ({ ...f, isVisible: e.target.checked }))}
                className="rounded border-stone-300"
              />
              Visible on /registrations
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-amber-800 disabled:opacity-50 dark:bg-amber-500 dark:text-stone-950"
          >
            {saving ? "Saving..." : editingId ? "Save Changes" : "Add Registration"}
          </button>
        </div>
      </form>

      {/* Existing Records */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-stone-900">
        <h3 className="text-sm font-bold text-stone-900 dark:text-white">
          Saved Registrations ({items.length})
        </h3>
        {loading ? (
          <p className="mt-3 text-xs text-stone-500">Loading registrations...</p>
        ) : items.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500 dark:border-stone-700">
            No registrations added yet. Add your Udyam Registration, FSSAI, or GST record above — customers will see them cleanly under the footer link <span className="font-mono">/registrations</span>.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {items.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 ${
                  item.isVisible
                    ? "border-stone-200 bg-stone-50/70 dark:border-stone-800 dark:bg-stone-950/60"
                    : "border-dashed border-stone-300 bg-stone-100/50 opacity-75 dark:border-stone-700 dark:bg-stone-950/30"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {item.category}
                      </span>
                      {item.isVerified && (
                        <BadgeCheck className="h-4 w-4 text-emerald-600" title="Verified" />
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-stone-900 dark:text-white">{item.title}</p>
                    {item.registrationNumber && (
                      <p className="mt-0.5 font-mono text-xs text-stone-600 dark:text-stone-300">
                        {item.registrationNumber}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleVisible(item)}
                      title={item.isVisible ? "Hide from public page" : "Show on public page"}
                      className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-800"
                    >
                      {item.isVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      title="Edit"
                      className="rounded-lg p-1.5 text-amber-700 hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-950"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      title="Delete"
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-950"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {item.issuingAuthority && (
                  <p className="mt-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                    Issued by: {item.issuingAuthority}
                  </p>
                )}
                {item.documentUrl && (
                  <a
                    href={item.documentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400"
                  >
                    <FileText className="h-3.5 w-3.5" /> View Certificate Link <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
