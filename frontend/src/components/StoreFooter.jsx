import { Link } from "react-router-dom";
import { Gift } from "lucide-react";
import { ChuskifyWordmark } from "./BrandLogo.jsx";
import { LanguageSelector } from "./LanguageSelector.jsx";
import { SocialMediaIconsBar } from "./SocialMediaIconsBar.jsx";

function StoreFooter({ onOpenReferralModal }) {
  return <footer className="mt-12 border-t border-[#D4AF37]/20 bg-[#070709] text-[#C2B89F] sm:mt-16">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-5 gap-y-8 px-4 py-9 sm:gap-8 sm:px-6 sm:py-12 md:grid-cols-4">
        <div className="col-span-2 flex flex-col items-center space-y-3 text-center md:col-span-1 md:items-start md:text-left">
          <div className="flex items-center">
            <ChuskifyWordmark variant="dark" className="h-9 w-auto" />
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-[#C2B89F]">
            Sirf Charcha Nahi, Ab Kuch Karna Hai! Late-night kulhad chai &amp; snacks across Indore (10 PM – 4 AM) + Open Idea-to-Execution Hub.
          </p>
          {onOpenReferralModal && <button
    type="button"
    onClick={onOpenReferralModal}
    className="mt-1 inline-flex min-h-[44px] w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F0CA65] via-[#D4AF37] to-[#B88E22] px-4 py-2.5 text-xs font-bold text-[#09090B] shadow-sm transition hover:from-[#F6D782] hover:to-[#C99B28] active:scale-[0.98] md:min-h-[38px] md:w-auto"
  >
              <Gift className="h-4 w-4 shrink-0" />
              <span>Free Chai Referral (40 Wallet Coins)</span>
            </button>}
          <SocialMediaIconsBar variant="footer" testId="footer-social-links" />
        </div>

        <div className="col-span-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Indore Zones</h4>
          <ul className="mt-2.5 space-y-1 text-xs text-stone-300">
            <li><Link to="/indore/vijay-nagar" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Vijay Nagar &amp; Scheme 54</Link></li>
            <li><Link to="/indore/bhawarkuan" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Bhawarkuan &amp; Hostels</Link></li>
            <li><Link to="/indore/sarafa" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Sarafa &amp; Old Palasia</Link></li>
          </ul>
        </div>

        <div className="col-span-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Charcha Hub</h4>
          <ul className="mt-2.5 space-y-1 text-xs text-stone-300">
            <li><Link to="/community" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Open Community Feed</Link></li>
            <li><Link to="/community?tab=ideas" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Idea Arena (300-Char)</Link></li>
            <li><Link to="/community?tab=projects" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Open Loops &amp; Projects</Link></li>
            <li><Link to="/community?tab=agreements" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">IP &amp; Agreements</Link></li>
          </ul>
        </div>

        <div className="col-span-2 border-t border-stone-900 pt-5 md:col-span-1 md:border-t-0 md:pt-0">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Orders &amp; Operations</h4>
          <ul className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-stone-300 md:grid-cols-1">
            <li><Link to="/orders" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Track &amp; Repeat Orders</Link></li>
            <li>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("cpc:open-support", { detail: { tab: "chat" } }))}
                className="inline-flex min-h-[36px] cursor-pointer items-center py-1 text-left hover:text-amber-400"
              >
                Help &amp; Support
              </button>
            </li>
            <li><Link to="/delivery-partner" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Delivery Partner Portal</Link></li>
            <li><Link to="/influencer-partnership" className="inline-flex min-h-[36px] items-center py-1 text-amber-400 hover:underline">Influencer Partnership</Link></li>
            <li><Link to="/ipptermsandcondition" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">IPP Terms (23 Sections)</Link></li>
            <li><Link to="/ipp/login" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Partner Login</Link></li>
            <li><Link to="/terms" className="inline-flex min-h-[36px] items-center py-1 hover:text-emerald-400">Terms &amp; Conditions</Link></li>
            <li><Link to="/refund-policy" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Refund &amp; Cancellation</Link></li>
            <li><Link to="/registrations" className="inline-flex min-h-[36px] items-center py-1 text-emerald-400 hover:underline">Udyam &amp; Licenses</Link></li>
            <li><Link to="/admin/login" className="inline-flex min-h-[36px] items-center py-1 hover:text-amber-400">Staff &amp; Ops Sign In</Link></li>
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4 border-t border-[#D4AF37]/15 px-4 pt-4 pb-24 text-center text-[11px] leading-relaxed text-[#C2B89F] lg:pb-5">
        <span>© {(/* @__PURE__ */ new Date()).getFullYear()} Chuskify · @chuskify.live · Indore, MP</span>
        <LanguageSelector variant="dark" />
      </div>
    </footer>;
}
export {
  StoreFooter
};
