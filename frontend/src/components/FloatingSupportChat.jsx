import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { HelpCircle, Lock, MessageCircleQuestion, Send, Tag, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest, getSocket } from "../services/api.js";
const FAQS = [
  {
    q: "What are the late-night delivery hours in Indore?",
    a: "Kitchen runs nightly from 10:00 PM to 4:00 AM across Vijay Nagar, Bhawarkuan, Sarafa, Palasia, LIG, and Geeta Bhawan. When paused, you can schedule an advance slot."
  },
  {
    q: "How do Wallet Coins, WhatsApp Verification & the 50-Coin Order Limit work?",
    a: "Verify your mobile via WhatsApp after signing up to earn 10 bonus Wallet Coins (1 Coin = \u20B91). You can redeem up to 50 Wallet Coins per order, plus earn 40 Coins when 2 friends join with your referral link. Suspicious/fake mobile verification attempts carry a -1 Coin penalty."
  },
  {
    q: "What happens if I cancel a Cash on Delivery (COD) order?",
    a: "Cancelling a COD order deducts a 10% cancellation fee into your Tapri Wallet (even if negative), which settles on your next order. After 2 COD cancellations, COD is disabled until you complete 2 prepaid UPI orders."
  },
  {
    q: "Can promo coupons be reused on another account or phone number?",
    a: "Single-use coupons are locked to both your @chaipecharcha.in account and 10-digit mobile number so each customer gets fair 1-time access."
  },
  {
    q: "How do Charcha Hub Open Loops, Projects & Challenges work?",
    a: "Create a free @chaipecharcha.in ID to share Tapri Stories, post 300-char ideas in Idea Arena, contribute step-by-step updates to Open Loops, launch Projects or Challenges, and lock versioned Ownership Agreements."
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
function FloatingSupportChat() {
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("chat");
  const [faqQuery, setFaqQuery] = useState("");
  const [tickets, setTickets] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [phoneLookup, setPhoneLookup] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [subject, setSubject] = useState("");
  const [firstMessage, setFirstMessage] = useState("");
  const [replyText, setReplyText] = useState("");
  const [error, setError] = useState("");
  const loadTickets = async (phoneOverride) => {
    try {
      const q = phoneOverride ? `?phone=${encodeURIComponent(phoneOverride)}` : "";
      const res = await apiRequest(`/api/support/tickets${q}`);
      setTickets(res.tickets);
      if (res.tickets.length > 0 && !selectedId) {
        setSelectedId(res.tickets[0].id);
      }
    } catch {
    }
  };
  const loadOrders = async () => {
    if (!user) {
      setMyOrders([]);
      return;
    }
    try {
      const res = await apiRequest("/api/orders/mine");
      setMyOrders(res.orders || []);
    } catch {
    }
  };
  useEffect(() => {
    if (!open || isAdmin || location.pathname.startsWith("/admin")) return;
    loadTickets(user ? void 0 : phoneLookup);
    loadOrders(user ? void 0 : phoneLookup);
    const socket = getSocket();
    const onMsg = (payload) => {
      setTickets((prev) => {
        const exists = prev.some((t) => t.id === payload.ticket.id);
        return exists ? prev.map((t) => t.id === payload.ticket.id ? payload.ticket : t) : [payload.ticket, ...prev];
      });
    };
    socket.on("support:message", onMsg);
    socket.on("support:ticket_created", onMsg);
    return () => {
      socket.off("support:message", onMsg);
      socket.off("support:ticket_created", onMsg);
    };
  }, [open, user, isAdmin, location.pathname]);
  useEffect(() => {
    const onCloseSupport = () => setOpen(false);
    window.addEventListener("cpc:close-support", onCloseSupport);
    return () => window.removeEventListener("cpc:close-support", onCloseSupport);
  }, []);
  if (isAdmin || location.pathname.startsWith("/admin")) {
    return null;
  }
  const activeTicket = tickets.find((t) => t.id === selectedId) || null;
  const isClosed = activeTicket?.status === "Resolved";
  const handleOrderSelect = (ordId) => {
    setSelectedOrderId(ordId);
    const picked = myOrders.find((o) => o.orderNumber === ordId || o.id === ordId);
    if (picked) {
      setSubject(`Order ${picked.orderNumber} (${picked.status}) \u2014 \u20B9${picked.totalAmount}`);
    }
  };
  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest("/api/support/tickets", {
        method: "POST",
        body: JSON.stringify({
          customerName: user?.fullName || "Guest Customer",
          customerPhone: user?.phone || phoneLookup,
          orderId: selectedOrderId || void 0,
          subject,
          message: firstMessage
        })
      });
      setTickets((prev) => [res.ticket, ...prev]);
      setSelectedId(res.ticket.id);
      setSubject("");
      setFirstMessage("");
      setSelectedOrderId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start support chat");
    }
  };
  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim() || isClosed) return;
    setError("");
    try {
      const res = await apiRequest(
        `/api/support/tickets/${activeTicket.id}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ text: replyText, asAdmin: false })
        }
      );
      setTickets((prev) => prev.map((t) => t.id === res.ticket.id ? res.ticket : t));
      setReplyText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reply");
    }
  };
  const filteredFaqs = FAQS.filter(
    (f) => f.q.toLowerCase().includes(faqQuery.toLowerCase()) || f.a.toLowerCase().includes(faqQuery.toLowerCase())
  );
  return <div className="fixed right-3 bottom-20 z-30 lg:right-6 lg:bottom-6">
      {!open ? <button
    type="button"
    onClick={() => setOpen(true)}
    aria-label="Open Support & FAQ"
    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-b-4 border-stone-950 bg-stone-900 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-amber-800 sm:px-4 sm:py-3 dark:border-amber-700 dark:bg-amber-500 dark:text-stone-950"
  >
          <MessageCircleQuestion className="h-4 w-4" />
          <span className="hidden sm:inline">Support &amp; FAQ</span>
        </button> : <div className="flex h-[min(480px,72vh)] w-[calc(100vw-24px)] max-w-[385px] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-[#FAF7F2] shadow-2xl dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center justify-between border-b border-stone-200 bg-stone-900 px-4 py-3 text-white dark:border-stone-800">
            <div>
              <p className="text-sm font-bold">Tapri Live Help Desk</p>
              <p className="text-[11px] text-stone-300">Order support agents &amp; instant FAQs</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close Support">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex border-b border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
            <button
    type="button"
    onClick={() => setTab("chat")}
    className={`flex-1 py-2 text-xs font-semibold ${tab === "chat" ? "border-b-2 border-amber-700 text-amber-800 dark:text-amber-400" : "text-stone-500"}`}
  >
              Live Chat
            </button>
            <button
    type="button"
    onClick={() => setTab("faq")}
    className={`flex-1 py-2 text-xs font-semibold ${tab === "faq" ? "border-b-2 border-amber-700 text-amber-800 dark:text-amber-400" : "text-stone-500"}`}
  >
              FAQs
            </button>
          </div>

          {tab === "faq" ? <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <input
    type="search"
    value={faqQuery}
    onChange={(e) => setFaqQuery(e.target.value)}
    placeholder="Search delivery hours, wallet, COD..."
    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
  />
              {filteredFaqs.map((f, idx) => <div key={idx} className="rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-950">
                  <p className="flex items-start gap-1.5 text-xs font-bold text-stone-900 dark:text-stone-100">
                    <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    {f.q}
                  </p>
                  <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">{f.a}</p>
                </div>)}
            </div> : <div className="flex flex-1 flex-col overflow-hidden p-3">
              {error && <div className="mb-2 rounded bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700">{error}</div>}

              {activeTicket ? <>
                  <div className="mb-2 flex items-center justify-between border-b border-stone-200 pb-2 text-xs dark:border-stone-800">
                    <div>
                      <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">{activeTicket.ticketNumber}</span>
                      <span
    className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${isClosed ? "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"}`}
  >
                        {isClosed ? "Closed" : "Open"}
                      </span>
                      {activeTicket.assignedAgentName && <p className="text-[10px] text-stone-500 dark:text-stone-400">Agent: {activeTicket.assignedAgentName}</p>}
                    </div>
                    <button
    type="button"
    onClick={() => setSelectedId(null)}
    className="text-[11px] font-semibold text-amber-700 underline"
  >
                      New Ticket
                    </button>
                  </div>

                  <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                    {activeTicket.messages.map((m) => <div
    key={m.id}
    className={`max-w-[85%] rounded-xl px-3 py-2 text-xs ${m.sender === "customer" ? "ml-auto bg-amber-700 text-white" : "border border-stone-200 bg-white text-stone-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"}`}
  >
                        <p className="text-[10px] opacity-75">{m.senderName}</p>
                        <p className="mt-0.5">{m.text}</p>
                        {m.couponCode && <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-900">
                            <Tag className="h-3 w-3" />
                            Coupon Issued: {m.couponCode}
                          </div>}
                      </div>)}
                  </div>

                  {isClosed ? <div className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-stone-100 px-3 py-2 text-[11px] font-semibold text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
                      <Lock className="h-3.5 w-3.5" />
                      This ticket is closed. Start a new ticket if you need more help.
                    </div> : <div className="mt-2 space-y-1.5">
                      <div className="flex flex-wrap gap-1">
                        {CUSTOMER_QUICK_REPLIES.map((qr) => (
                          <button
                            key={qr}
                            type="button"
                            onClick={() => setReplyText(qr)}
                            className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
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
                          className="rounded-lg bg-stone-900 px-3 py-1.5 text-white dark:bg-amber-500 dark:text-stone-950"
                          aria-label="Send Message"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>}
                </> : <form onSubmit={handleCreateTicket} className="space-y-2.5 overflow-y-auto">
                  {!user && <div className="flex gap-2">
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
      loadTickets(phoneLookup);
      loadOrders(phoneLookup);
    }}
    className="rounded-lg border border-stone-300 px-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-100 dark:hover:bg-stone-800"
  >
                        Load
                      </button>
                    </div>}

                  {myOrders.length > 0 && <div>
                      <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                        Select Your Order (Quick Suggestion)
                      </label>
                      <select
    value={selectedOrderId}
    onChange={(e) => handleOrderSelect(e.target.value)}
    className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
  >
                        <option value="">General query (no specific order)</option>
                        {myOrders.map((ord) => <option key={ord.id} value={ord.orderNumber}>
                            {ord.orderNumber} · {ord.items.map((i) => `${i.qty}\xD7 ${i.name}`).join(", ").slice(0, 28)} · ₹{ord.totalAmount} ({ord.status})
                          </option>)}
                      </select>
                    </div>}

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
                          className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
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
    placeholder="How can our support agent help you?"
    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400"
  />
                  <button
    type="submit"
    className="w-full rounded-lg bg-amber-700 py-2 text-xs font-semibold text-white hover:bg-amber-800"
  >
                    Start Live Support Chat
                  </button>
                </form>}
            </div>}
        </div>}
    </div>;
}
export {
  FloatingSupportChat
};
