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
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#F5F0E6]">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
            Trust, Udyam &amp; Legal Registrations
          </h1>
          <p className="mt-1 text-xs text-[#9A9AA4]">
            Add official documents (Udyam, FSSAI, GST, Shop &amp; Est.). Displayed via the dedicated footer link{" "}
            <a
              href="/registrations"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#D4AF37] underline"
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
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#121216] px-3.5 py-2 text-xs font-semibold text-[#EAE4D7] hover:bg-white/[0.05]"
        >
          Preview Public Page <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-400">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300">
          {notice}
        </div>
      )}

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#121216] p-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#F5F0E6]">
            {editingId ? <Edit3 className="h-4 w-4 text-[#D4AF37]" /> : <Plus className="h-4 w-4 text-emerald-400" />}
            {editingId ? "Edit Registration Record" : "Add New Registration / License"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#9A9AA4] hover:bg-white/[0.08]"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-[11px] font-semibold text-[#A8A8B3]">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Udyam MSME Registration"
              className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0F0F13] px-3 py-2 text-xs text-[#F5F0E6] focus:border-[#D4AF37] focus:bg-[#0B0B0E] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[#A8A8B3]">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0F0F13] px-3 py-2 text-xs text-[#F5F0E6] focus:border-[#D4AF37] focus:bg-[#0B0B0E] focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[#A8A8B3]">Registration / License No.</label>
            <input
              type="text"
              value={form.registrationNumber}
              onChange={(e) => setForm((f) => ({ ...f, registrationNumber: e.target.value }))}
              placeholder="e.g. UDYAM-MP-23-XXXXXXX"
              className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0F0F13] px-3 py-2 font-mono text-xs text-[#F5F0E6] focus:border-[#D4AF37] focus:bg-[#0B0B0E] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[#A8A8B3]">Issuing Authority</label>
            <input
              type="text"
              value={form.issuingAuthority}
              onChange={(e) => setForm((f) => ({ ...f, issuingAuthority: e.target.value }))}
              placeholder="Ministry of MSME, Govt. of India"
              className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0F0F13] px-3 py-2 text-xs text-[#F5F0E6] focus:border-[#D4AF37] focus:bg-[#0B0B0E] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[#A8A8B3]">Issued Date</label>
            <input
              type="text"
              value={form.issuedDate}
              onChange={(e) => setForm((f) => ({ ...f, issuedDate: e.target.value }))}
              placeholder="e.g. 12 Jan 2026"
              className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0F0F13] px-3 py-2 text-xs text-[#F5F0E6] focus:border-[#D4AF37] focus:bg-[#0B0B0E] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[#A8A8B3]">Valid Until (optional)</label>
            <input
              type="text"
              value={form.validUntil}
              onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))}
              placeholder="e.g. Permanent / Mar 2028"
              className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0F0F13] px-3 py-2 text-xs text-[#F5F0E6] focus:border-[#D4AF37] focus:bg-[#0B0B0E] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-semibold text-[#A8A8B3]">
              Certificate / Verification Link (URL — shown as clickable button)
            </label>
            <input
              type="url"
              value={form.documentUrl}
              onChange={(e) => setForm((f) => ({ ...f, documentUrl: e.target.value }))}
              placeholder="https://udyamregistration.gov.in/... or Google Drive/PDF link"
              className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0F0F13] px-3 py-2 text-xs text-[#F5F0E6] focus:border-[#D4AF37] focus:bg-[#0B0B0E] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-[#A8A8B3]">Short Note / Trust Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="e.g. Registered micro-enterprise operating under Chuskify."
              className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0F0F13] px-3 py-2 text-xs text-[#F5F0E6] focus:border-[#D4AF37] focus:bg-[#0B0B0E] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#D5D5DC]">
            <label className="inline-flex items-center gap-1.5 font-medium">
              <input
                type="checkbox"
                checked={form.isVerified}
                onChange={(e) => setForm((f) => ({ ...f, isVerified: e.target.checked }))}
                className="rounded border-white/[0.12]"
              />
              Show Verified Badge
            </label>
            <label className="inline-flex items-center gap-1.5 font-medium">
              <input
                type="checkbox"
                checked={form.isVisible}
                onChange={(e) => setForm((f) => ({ ...f, isVisible: e.target.checked }))}
                className="rounded border-white/[0.12]"
              />
              Visible on /registrations
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] text-[#09090B] px-5 py-2.5 text-xs font-bold transition hover:bg-[#E2BF52] disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Save Changes" : "Add Registration"}
          </button>
        </div>
      </form>

      {/* Existing Records */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#121216] p-5">
        <h3 className="text-sm font-bold text-[#F5F0E6]">
          Saved Registrations ({items.length})
        </h3>
        {loading ? (
          <p className="mt-3 text-xs text-[#9A9AA4]">Loading registrations...</p>
        ) : items.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/[0.12] p-6 text-center text-xs text-[#9A9AA4]">
            No registrations added yet. Add your Udyam Registration, FSSAI, or GST record above — customers will see them cleanly under the footer link <span className="font-mono">/registrations</span>.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {items.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 ${
                  item.isVisible
                    ? "border-white/[0.08] bg-[#0F0F13]/70"
                    : "border-dashed border-white/[0.12] bg-[#0B0B0E]/60 opacity-75"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        {item.category}
                      </span>
                      {item.isVerified && (
                        <BadgeCheck className="h-4 w-4 text-emerald-400" title="Verified" />
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-[#F5F0E6]">{item.title}</p>
                    {item.registrationNumber && (
                      <p className="mt-0.5 font-mono text-xs text-[#A8A8B3]">
                        {item.registrationNumber}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleVisible(item)}
                      title={item.isVisible ? "Hide from public page" : "Show on public page"}
                      className="rounded-lg p-1.5 text-[#9A9AA4] hover:bg-white/[0.12] hover:bg-white/[0.08]"
                    >
                      {item.isVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      title="Edit"
                      className="rounded-lg p-1.5 text-[#D4AF37] hover:bg-amber-100"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      title="Delete"
                      className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {item.issuingAuthority && (
                  <p className="mt-1.5 text-[11px] text-[#9A9AA4]">
                    Issued by: {item.issuingAuthority}
                  </p>
                )}
                {item.documentUrl && (
                  <a
                    href={item.documentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#D4AF37] hover:underline"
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
