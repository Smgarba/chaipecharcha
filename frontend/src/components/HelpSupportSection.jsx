import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  History,
  MessageCircleQuestion,
  ReceiptText,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Tag
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest, getAuthToken, getSocket } from "../services/api.js";
import {
  FAQS,
  SUPPORT_UPDATED_EVENT,
  cleanPhoneNumber,
  emitSupportUpdated,
  fetchCustomerSupportTickets,
  formatChatTime,
  openLiveSupport,
  readSavedSupportPhone,
  saveActiveTicketId,
  saveSupportPhone,
  sortTicketsNewestFirst
} from "./FloatingSupportChat.jsx";

function HelpSupportSection({ storeSettings }) {
  const { user, loading: authLoading } = useAuth();
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(() => user?.phone || readSavedSupportPhone());
  const [lookupPhone, setLookupPhone] = useState(() => readSavedSupportPhone());
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [createdTicket, setCreatedTicket] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketsError, setTicketsError] = useState("");
  const lookupPhoneRef = useRef(lookupPhone);

  useEffect(() => {
    lookupPhoneRef.current = lookupPhone;
  }, [lookupPhone]);

  useEffect(() => {
    if (user?.fullName) {
      setName((prev) => prev || user.fullName);
    }
    const userPhone = cleanPhoneNumber(user?.phone);
    if (userPhone.length >= 10) {
      const last10 = userPhone.slice(-10);
      setPhone((prev) => prev || last10);
      setLookupPhone((prev) => prev || last10);
      saveSupportPhone(last10);
    }
  }, [user?.fullName, user?.phone]);

  const loadTickets = useCallback(
    async (phoneOverride) => {
      const candidate =
        phoneOverride !== undefined ? phoneOverride : lookupPhoneRef.current || user?.phone || "";
      const cleaned = cleanPhoneNumber(candidate);
      if (!user && cleaned.length < 10) {
        setTickets([]);
        setTicketsError("");
        return;
      }
      setLoadingTickets(true);
      setTicketsError("");
      try {
        const { tickets: sorted } = await fetchCustomerSupportTickets(user, cleaned);
        setTickets(sorted);
        if (cleaned.length >= 10) {
          saveSupportPhone(cleaned);
        }
      } catch (err) {
        setTicketsError(err instanceof Error ? err.message : "Could not load your tickets.");
      } finally {
        setLoadingTickets(false);
      }
    },
    [user]
  );

  // Hydrate persisted tickets on page load / refresh once auth resolves
  useEffect(() => {
    if (authLoading) return;
    loadTickets();
  }, [authLoading, user?.id, loadTickets]);

  // Sync with FloatingSupportChat creates/replies and real-time Socket.IO admin replies
  useEffect(() => {
    if (authLoading) return;
    const onSupportUpdated = (event) => {
      const incoming = event?.detail?.ticket;
      if (incoming && incoming.id) {
        const tPhone = cleanPhoneNumber(incoming.customerPhone);
        if (tPhone.length >= 10) {
          const last10 = tPhone.slice(-10);
          setLookupPhone(last10);
          lookupPhoneRef.current = last10;
        }
        setTickets((prev) =>
          sortTicketsNewestFirst([incoming, ...prev.filter((t) => t.id !== incoming.id)])
        );
        return;
      }
      loadTickets(event?.detail?.phone);
    };
    const belongsToCustomer = (ticket) => {
      if (!ticket) return false;
      const tPhone = cleanPhoneNumber(ticket.customerPhone);
      const tEmail = String(ticket.customerEmail || "").trim().toLowerCase();
      const activePhone = cleanPhoneNumber(user?.phone || lookupPhoneRef.current);
      if (user) {
        const uPhone = cleanPhoneNumber(user.phone);
        const uEmail = String(user.email || "").trim().toLowerCase();
        return Boolean(
          (ticket.userId && ticket.userId === user.id) ||
            (uPhone.length >= 10 && tPhone.endsWith(uPhone.slice(-10))) ||
            (uEmail && tEmail === uEmail) ||
            (!ticket.userId && activePhone.length >= 10 && tPhone.endsWith(activePhone.slice(-10)))
        );
      }
      return activePhone.length >= 10 && tPhone.endsWith(activePhone.slice(-10));
    };
    const onSocketTicket = (payload) => {
      const incoming = payload?.ticket;
      if (!incoming || !belongsToCustomer(incoming)) return;
      setTickets((prev) =>
        sortTicketsNewestFirst([incoming, ...prev.filter((t) => t.id !== incoming.id)])
      );
    };
    const socket = getSocket();
    const joinTickets = () => {
      const token = getAuthToken();
      const phoneKey = cleanPhoneNumber(user?.phone || lookupPhoneRef.current);
      for (const t of tickets) {
        if (t?.id) {
          socket.emit("join:ticket", {
            ticketId: t.id,
            phone: phoneKey || t.customerPhone || "",
            ...(token ? { token } : {})
          });
        }
      }
    };
    if (socket.connected) joinTickets();
    window.addEventListener(SUPPORT_UPDATED_EVENT, onSupportUpdated);
    socket.on("connect", joinTickets);
    socket.on("support:message", onSocketTicket);
    socket.on("support:ticket_created", onSocketTicket);
    return () => {
      window.removeEventListener(SUPPORT_UPDATED_EVENT, onSupportUpdated);
      socket.off("connect", joinTickets);
      socket.off("support:message", onSocketTicket);
      socket.off("support:ticket_created", onSocketTicket);
    };
  }, [authLoading, user, tickets, loadTickets]);

  const openTicketCount = useMemo(
    () => tickets.filter((t) => t.status !== "Resolved").length,
    [tickets]
  );

  const handleLookupSubmit = async (e) => {
    e.preventDefault();
    const cleaned = cleanPhoneNumber(lookupPhone);
    if (cleaned.length < 10) {
      setTicketsError("Enter a valid 10-digit mobile number to load tickets.");
      return;
    }
    const last10 = cleaned.slice(-10);
    setLookupPhone(last10);
    lookupPhoneRef.current = last10;
    setPhone((prev) => prev || last10);
    saveSupportPhone(last10);
    await loadTickets(last10);
    emitSupportUpdated({ phone: last10 });
  };

  const handleDirectSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const cleanPhone = cleanPhoneNumber(phone || user?.phone);
    if (cleanPhone.length < 10) {
      setFormError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!subject.trim() || !message.trim()) {
      setFormError("Please enter both a topic and your message.");
      return;
    }
    setSubmitting(true);
    try {
      const normalizedPhone = cleanPhone.slice(-10);
      const res = await apiRequest("/api/support/tickets", {
        method: "POST",
        body: JSON.stringify({
          customerName: (name || user?.fullName || "Guest Customer").trim(),
          customerPhone: normalizedPhone,
          subject: subject.trim(),
          message: message.trim()
        })
      });
      setCreatedTicket(res.ticket);
      setTickets((prev) =>
        sortTicketsNewestFirst([res.ticket, ...prev.filter((t) => t.id !== res.ticket.id)])
      );
      setLookupPhone(normalizedPhone);
      lookupPhoneRef.current = normalizedPhone;
      setSubject("");
      setMessage("");
      saveSupportPhone(normalizedPhone);
      saveActiveTicketId(res.ticket.id);
      emitSupportUpdated({ ticket: res.ticket, phone: normalizedPhone });
      openLiveSupport("chat", { phone: normalizedPhone, ticketId: res.ticket.id });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not send support request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="help-support"
      aria-label="Help and Support"
      className="border-t border-[#D4AF37]/15 bg-[#09090B] py-10 text-[#F5F0E6] sm:py-14"
    >
      <div className="mx-auto max-w-7xl px-3.5 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">
              Customer Support
              <span aria-hidden="true"> · </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3 w-3" />
                {storeSettings?.openTime || "10 PM"} – {storeSettings?.closeTime || "4 AM"}
              </span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#F5F0E6] sm:text-3xl">
              Need help with an order?
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openLiveSupport("chat")}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F0CA65] to-[#D4AF37] px-5 py-2.5 text-xs font-bold whitespace-nowrap text-[#09090B] shadow-[0_8px_24px_rgba(212,175,55,0.22)] transition hover:brightness-105"
            >
              <MessageCircleQuestion className="h-4 w-4" />
              <span>Start Live Support Chat</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormOpen((v) => !v);
                setCreatedTicket(null);
                setFormError("");
              }}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#121216] px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-[#F0CA65] transition hover:border-[#D4AF37]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{formOpen ? "Close Ticket Form" : "Send Quick Ticket"}</span>
            </button>
          </div>
        </div>

        {/* Inline Direct Ticket Form (opens live chat right after submit) */}
        {formOpen && (
          <div className="mt-6 rounded-2xl border border-[#D4AF37]/25 bg-[#101014] p-4 sm:p-6">
            {createdTicket ? (
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <p className="text-sm font-bold text-[#F5F0E6]">
                      Support Ticket Created:{" "}
                      <span className="font-mono text-[#F0CA65]">{createdTicket.ticketNumber}</span>
                    </p>
                    <p className="mt-1 text-xs text-[#C2B89F]">
                      Live replies appear directly inside your Tapri Live Help Desk chat &amp; history.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openLiveSupport("chat", { ticketId: createdTicket.id })}
                    className="min-h-[38px] cursor-pointer rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#09090B]"
                  >
                    Open Live Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreatedTicket(null)}
                    className="min-h-[38px] cursor-pointer rounded-xl border border-[#F5F0E6]/20 px-4 py-2 text-xs font-semibold text-[#F5F0E6]"
                  >
                    New Ticket
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDirectSubmit} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#F5F0E6]">Create Support Ticket</p>
                  <span className="text-[11px] text-[#C2B89F]">Live reply &amp; chat history saved</span>
                </div>

                {formError && (
                  <p className="rounded-lg border border-red-500/35 bg-red-950/40 px-3 py-2 text-xs text-red-200">
                    {formError}
                  </p>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="min-h-[42px] w-full rounded-xl border border-[#F5F0E6]/15 bg-[#09090B] px-3.5 py-2 text-xs text-[#F5F0E6] placeholder:text-[#C2B89F]/55 focus:border-[#D4AF37] focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="min-h-[42px] w-full rounded-xl border border-[#F5F0E6]/15 bg-[#09090B] px-3.5 py-2 text-xs text-[#F5F0E6] placeholder:text-[#C2B89F]/55 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Topic or Order ID (e.g. #ITN-2041 · UTR / ETA)"
                  className="min-h-[42px] w-full rounded-xl border border-[#F5F0E6]/15 bg-[#09090B] px-3.5 py-2 text-xs text-[#F5F0E6] placeholder:text-[#C2B89F]/55 focus:border-[#D4AF37] focus:outline-none"
                />

                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your issue so our support team can reply quickly..."
                  className="w-full rounded-xl border border-[#F5F0E6]/15 bg-[#09090B] px-3.5 py-2.5 text-xs text-[#F5F0E6] placeholder:text-[#C2B89F]/55 focus:border-[#D4AF37] focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F0CA65] to-[#D4AF37] px-5 py-2 text-xs font-bold text-[#09090B] transition hover:brightness-105 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{submitting ? "Sending..." : "Submit & Open Live Chat"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Action Cards (Strictly Customer-Only) */}
        <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => openLiveSupport("chat")}
            className="flex cursor-pointer flex-col items-start gap-2.5 rounded-2xl border border-[#D4AF37]/25 bg-[#101014] p-4 text-left transition hover:border-[#D4AF37]/60 sm:p-5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#F0CA65]">
              <MessageCircleQuestion className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#F5F0E6]">Live Help Desk</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#C2B89F]">
                Chat live for order ETA, UTR verification, or hostel bulk orders.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => openLiveSupport("history")}
            className="flex cursor-pointer flex-col items-start gap-2.5 rounded-2xl border border-[#F5F0E6]/12 bg-[#101014] p-4 text-left transition hover:border-[#D4AF37]/50 sm:p-5"
          >
            <div className="flex w-full items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F0E6]/8 text-[#F0CA65]">
                <History className="h-5 w-5" />
              </span>
              {tickets.length > 0 && (
                <span className="font-mono text-[11px] font-semibold text-[#F0CA65] tabular-nums">
                  {tickets.length} saved{openTicketCount > 0 ? ` · ${openTicketCount} open` : ""}
                </span>
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F5F0E6]">Chat History</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#C2B89F]">
                Reopen past tickets and check every reply &amp; courtesy coupon issued.
              </p>
            </div>
          </button>

          <Link
            to="/orders"
            className="flex flex-col items-start gap-2.5 rounded-2xl border border-[#F5F0E6]/12 bg-[#101014] p-4 text-left transition hover:border-[#D4AF37]/50 sm:p-5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F0E6]/8 text-[#F0CA65]">
              <ReceiptText className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#F5F0E6]">Track &amp; Repeat</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#C2B89F]">
                Check live order status, view invoices, or repeat your last chai order.
              </p>
            </div>
          </Link>

          <Link
            to="/refund-policy"
            className="flex flex-col items-start gap-2.5 rounded-2xl border border-[#F5F0E6]/12 bg-[#101014] p-4 text-left transition hover:border-[#D4AF37]/50 sm:p-5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F0E6]/8 text-[#F0CA65]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#F5F0E6]">Refund &amp; Policy</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#C2B89F]">
                Clear cancellation rules, COD policy, and instant coin refund details.
              </p>
            </div>
          </Link>
        </div>

        {/* Persisted Support Tickets List (visible after page refresh!) */}
        <div className="mt-6 rounded-2xl border border-[#D4AF37]/20 bg-[#101014] p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#D4AF37]" />
              <h3 className="text-sm font-bold text-[#F5F0E6]">Your Support Tickets</h3>
              {tickets.length > 0 && (
                <span className="font-mono text-[11px] text-[#C2B89F] tabular-nums">
                  ({tickets.length})
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!user && (
                <form onSubmit={handleLookupSubmit} className="flex items-center gap-1.5">
                  <input
                    type="tel"
                    value={lookupPhone}
                    onChange={(e) => setLookupPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    aria-label="Lookup tickets by mobile number"
                    className="min-h-[36px] w-40 rounded-lg border border-[#F5F0E6]/15 bg-[#09090B] px-3 text-xs text-[#F5F0E6] placeholder:text-[#C2B89F]/55 focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loadingTickets}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/35 bg-[#121216] px-3 text-xs font-semibold text-[#F0CA65] hover:border-[#D4AF37] disabled:opacity-50"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>Find</span>
                  </button>
                </form>
              )}
              {(user || cleanPhoneNumber(lookupPhone).length >= 10) && (
                <button
                  type="button"
                  onClick={() => loadTickets()}
                  disabled={loadingTickets}
                  aria-label="Refresh tickets"
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#F5F0E6]/15 bg-[#09090B] px-3 text-xs font-semibold text-[#C2B89F] transition hover:border-[#D4AF37]/40 hover:text-[#F5F0E6] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingTickets ? "animate-spin" : ""}`} />
                  <span>Refresh</span>
                </button>
              )}
            </div>
          </div>

          {ticketsError && (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-red-500/35 bg-red-950/35 px-3.5 py-2 text-xs text-red-200">
              <span>{ticketsError}</span>
              <button
                type="button"
                onClick={() => loadTickets()}
                className="shrink-0 cursor-pointer font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {loadingTickets && tickets.length === 0 ? (
            <p className="mt-4 text-xs text-[#C2B89F]">Loading your saved support tickets...</p>
          ) : tickets.length === 0 ? (
            <p className="mt-3 text-xs text-[#C2B89F]">
              {user
                ? "No support tickets yet. Start a live chat or submit a quick ticket above — every reply stays saved here after refresh."
                : "Already raised a ticket? Enter your 10-digit mobile number above to reopen past conversations and admin replies."}
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tickets.map((tkt) => {
                const lastMsg = tkt.messages?.[tkt.messages.length - 1];
                const isClosed = tkt.status === "Resolved";
                return (
                  <button
                    key={tkt.id}
                    type="button"
                    onClick={() => openLiveSupport("chat", { ticketId: tkt.id, phone: tkt.customerPhone })}
                    className="flex cursor-pointer flex-col justify-between gap-2.5 rounded-xl border border-[#F5F0E6]/12 bg-[#09090B] p-3.5 text-left transition hover:border-[#D4AF37]/55"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#F0CA65]">
                          {tkt.ticketNumber}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            isClosed
                              ? "bg-stone-800 text-stone-300"
                              : "bg-emerald-950/80 text-emerald-300"
                          }`}
                        >
                          {isClosed ? "Resolved" : "Open"}
                        </span>
                      </div>
                      <p className="line-clamp-1 text-xs font-semibold text-[#F5F0E6]">
                        {tkt.subject}
                      </p>
                      {lastMsg && (
                        <p className="line-clamp-2 text-[11px] leading-relaxed text-[#C2B89F]">
                          {lastMsg.sender === "customer"
                            ? "You: "
                            : `${lastMsg.senderName || "Support"}: `}
                          {lastMsg.text}
                        </p>
                      )}
                      {tkt.issuedCouponCode && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-950/70 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                          <Tag className="h-3 w-3" />
                          {tkt.issuedCouponCode}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#F5F0E6]/10 pt-2 text-[10px] text-[#C2B89F]">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {formatChatTime(tkt.updatedAt || tkt.createdAt)}
                      </span>
                      <span className="font-semibold text-[#F0CA65]">
                        Open Chat ({tkt.messages?.length || 0}) →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick FAQ Accordion */}
        <div className="mt-6 divide-y divide-[#F5F0E6]/10 overflow-hidden rounded-2xl border border-[#F5F0E6]/10 bg-[#101014]">
          {FAQS.slice(0, 4).map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-4 px-4 py-3.5 text-left text-xs font-semibold text-[#F5F0E6] transition hover:text-[#F0CA65] sm:px-5 sm:text-sm"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#D4AF37] transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="px-4 pb-4 text-xs leading-relaxed text-[#C2B89F] sm:px-5">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export { HelpSupportSection, openLiveSupport };
