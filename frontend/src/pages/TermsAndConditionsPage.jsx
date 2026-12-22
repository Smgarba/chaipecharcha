import { Link } from "react-router-dom";
import { SeoHead } from "../components/SeoHead.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";

const SECTIONS = [
  {
    title: "1. Account Registration & Email OTP Verification",
    body: "When creating a Chuskify account, you agree to provide accurate contact details including a valid email address and mobile number. Accounts must be verified using our 6-digit Email OTP before login is activated. Upon successful first-time email verification, +10 bonus Wallet Coins are credited to your account."
  },
  {
    title: "2. Orders, Operating Hours & Delivery Areas",
    body: "Chuskify operates late-night pure-veg kulhad chai and snack delivery across serviceable Indore zones (Vijay Nagar, Bhawarkuan, Sarafa, Palasia, LIG, and Geeta Bhawan) typically between 10:00 PM and 4:00 AM. Estimated delivery times depend on kitchen volume, weather, and rider availability."
  },
  {
    title: "3. Payments, Wallet Coins & Coupons",
    body: "Orders may be paid via verified Direct UPI (with UTR submission) or Cash on Delivery (COD) where eligible. Up to 50 Wallet Coins (₹50) may be redeemed per order. Wallet Coins and promotional coupon codes cannot be combined on the same order unless explicitly stated."
  },
  {
    title: "4. Cancellations, COD Policy & Refunds",
    body: "You may cancel an order while its status is New or Accepted. Once preparation starts, freshly brewed beverages cannot be cancelled. Repeated COD cancellations may incur a 10% wallet fee and temporarily restrict COD until prepaid UPI orders are completed. Refer to our Refund Policy for full details."
  },
  {
    title: "5. Charcha Hub & Community Guidelines",
    body: "Users participating in stories, idea pitches, open-loop projects, or direct messages must post lawful, respectful, non-spam content. Intellectual property splits and agreements created inside Charcha Hub govern collaboration among participating members."
  },
  {
    title: "6. Privacy & Data Security",
    body: "We store passwords and verification OTPs using cryptographic hashing and never share your private email or phone number publicly. Session tokens are protected over HTTPS with HTTP-only cookie options."
  },
  {
    title: "7. Policy Updates & Contact",
    body: "Chuskify may update these Terms & Conditions from time to time to reflect service improvements or legal compliance. Continued use of chuskify.live constitutes acceptance of the latest published terms. For support, reach out through the in-app Support Live Chat."
  }
];

function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900 dark:bg-[#041812] dark:text-emerald-50">
      <SeoHead
        title="Terms & Conditions | Chuskify"
        description="Official Terms & Conditions for Chuskify accounts, Email OTP verification, late-night chai delivery in Indore, Wallet Coins, and Charcha Hub."
        canonicalPath="/terms"
      />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
          Chuskify · chuskify.live
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-stone-900 sm:text-4xl dark:text-white">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-xs text-stone-500 dark:text-emerald-200/65">
          Last updated: December 2026
        </p>

        <div className="mt-6 space-y-5 rounded-2xl border border-stone-200 bg-white p-6 text-sm leading-relaxed text-stone-700 shadow-sm sm:p-8 dark:border-emerald-800/40 dark:bg-[#0B1F1A] dark:text-emerald-50/90">
          {SECTIONS.map((sec) => (
            <section key={sec.title} className="border-b border-stone-100 pb-5 last:border-b-0 last:pb-0 dark:border-emerald-900/40">
              <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">
                {sec.title}
              </h2>
              <p className="mt-1.5">{sec.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to="/"
            className="chuskify-btn-3d inline-flex min-h-[42px] items-center rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Back to Chuskify
          </Link>
          <Link
            to="/refund-policy"
            className="inline-flex min-h-[42px] items-center rounded-xl border border-stone-300 bg-white px-5 py-2 text-xs font-semibold text-stone-800 hover:border-emerald-600 dark:border-emerald-700/50 dark:bg-[#0B1F1A] dark:text-emerald-100"
          >
            Read Refund Policy
          </Link>
          <Link
            to="/ipptermsandcondition"
            className="inline-flex min-h-[42px] items-center rounded-xl border border-stone-300 bg-white px-5 py-2 text-xs font-semibold text-stone-800 hover:border-emerald-600 dark:border-emerald-700/50 dark:bg-[#0B1F1A] dark:text-emerald-100"
          >
            IPP Partner Terms
          </Link>
        </div>
      </div>
      <StoreFooter />
    </div>
  );
}

export { TermsAndConditionsPage };
