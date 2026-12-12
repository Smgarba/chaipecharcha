import { Link } from "react-router-dom";
import { Gift } from "lucide-react";
import { BrandLogo } from "./BrandLogo.jsx";
function StoreFooter({ onOpenReferralModal }) {
  return <footer className="mt-16 border-t border-stone-200 bg-stone-950 text-stone-300 dark:border-stone-800">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-amber-400">
            <BrandLogo className="h-7 w-7" />
            <span className="font-display text-lg font-bold text-white">CHAI PE CHARCHA</span>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-amber-400">
            Powered by ITN (Indori Tea Night)
          </p>
          <p className="text-xs leading-relaxed text-stone-400">
            Sirf Charcha Nahi, Ab Kuch Karna Hai! Late-night kulhad chai &amp; snacks across Indore (10 PM – 4 AM) + Open Idea-to-Execution Hub.
          </p>
          {onOpenReferralModal && <button
    type="button"
    onClick={onOpenReferralModal}
    className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-stone-950 shadow-sm hover:bg-amber-400"
  >
              <Gift className="h-3.5 w-3.5" />
              Free Chai Referral (40 Wallet Coins)
            </button>}
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Indore Late-Night Zones</h4>
          <ul className="mt-3 space-y-2 text-xs text-stone-400">
            <li><Link to="/indore/vijay-nagar" className="hover:text-amber-400">Vijay Nagar &amp; Scheme 54</Link></li>
            <li><Link to="/indore/bhawarkuan" className="hover:text-amber-400">Bhawarkuan &amp; Hostels</Link></li>
            <li><Link to="/indore/sarafa" className="hover:text-amber-400">Sarafa &amp; Old Palasia</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Charcha Collaboration</h4>
          <ul className="mt-3 space-y-2 text-xs text-stone-400">
            <li><Link to="/community" className="hover:text-amber-400">Open Community Feed</Link></li>
            <li><Link to="/community?tab=ideas" className="hover:text-amber-400">Idea Arena (300-Char Pitch)</Link></li>
            <li><Link to="/community?tab=projects" className="hover:text-amber-400">Open Loops &amp; Projects</Link></li>
            <li><Link to="/community?tab=agreements" className="hover:text-amber-400">IP &amp; Revenue Agreements</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Orders &amp; Operations</h4>
          <ul className="mt-3 space-y-2 text-xs text-stone-400">
            <li><Link to="/orders" className="hover:text-amber-400">Track &amp; Repeat Orders</Link></li>
            <li><Link to="/delivery-partner" className="hover:text-amber-400">Delivery Partner Portal</Link></li>
            <li><Link to="/refund-policy" className="hover:text-amber-400">Refund &amp; Cancellation Policy</Link></li>
            <li><Link to="/admin/login" className="hover:text-amber-400">Staff &amp; Ops Sign In</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-stone-800 px-4 py-4 text-center text-[11px] text-stone-500">
        © {(/* @__PURE__ */ new Date()).getFullYear()} CHAI PE CHARCHA — POWERED BY ITN · @chaipecharcha.in · Indore, MP
      </div>
    </footer>;
}
export {
  StoreFooter
};
