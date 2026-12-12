import { Link } from "react-router-dom";
import { SeoHead } from "../components/SeoHead.jsx";
import { StoreFooter } from "../components/StoreFooter.jsx";
function RefundPolicyPage() {
  return <div className="min-h-screen bg-[#FAF7F2] dark:bg-stone-950">
      <SeoHead
    title="Refund, Cancellation & Quality Policy | Chai Pe Charcha ITN"
    description="Transparent self-cancellation window, COD fee rules, direct UPI refunds, and spill replacement guarantee at Chai Pe Charcha ITN Indore."
    canonicalPath="/refund-policy"
  />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-wider text-amber-800 dark:text-amber-400">
          CHAI PE CHARCHA — POWERED BY ITN
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-stone-900 dark:text-stone-100">
          Refund, Cancellation &amp; Quality Assurance Policy
        </h1>

        <div className="mt-6 space-y-5 rounded-2xl border border-stone-200 bg-white p-6 text-sm leading-relaxed text-stone-700 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300">
          <section>
            <h2 className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">1. Self-Cancellation Window &amp; COD Protection</h2>
            <p className="mt-1">
              Customers may cancel orders directly from the Storefront Tracker or Order History while the order status is <strong>New</strong> or <strong>Accepted</strong>. Once preparation begins in the kitchen, freshly brewed chai and snacks cannot be cancelled.
            </p>
            <p className="mt-2">
              Cancelling a Cash on Delivery (COD) order deducts a <strong>10% cancellation fee</strong> from your Tapri Wallet (negative balances are carried forward and settled on your next order). Two COD cancellations automatically disable COD until <strong>2 prepaid UPI orders</strong> are completed.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">2. Direct UPI &amp; UTR Refunds</h2>
            <p className="mt-1">
              If an order with verified UPI payment is cancelled within the eligible window or rejected due to unavailability, a full refund is processed back to the original UPI VPA within 24–48 hours.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">3. Wallet Coins &amp; WhatsApp Verification</h2>
            <p className="mt-1">
              Verified mobile accounts earn 10 bonus Wallet Coins upon WhatsApp verification. Up to <strong>50 Wallet Coins (₹50)</strong> can be redeemed per order, and all Tax Invoices itemize coupon discounts, redeemed coins, and any settled penalty balance. Attempting fake/invalid mobile verifications incurs a -1 Coin penalty.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">4. Spill or Temperature Guarantee</h2>
            <p className="mt-1">
              If your kulhad flask arrives spilled or missing items, open the floating Support Live Chat within 30 minutes of delivery. Our Operations Desk can issue an instant replacement, partial refund, or courtesy discount coupon.
            </p>
          </section>
        </div>

        <Link
    to="/"
    className="mt-6 inline-block rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
  >
          Back to Tapri Storefront
        </Link>
      </div>
      <StoreFooter />
    </div>;
}
export {
  RefundPolicyPage
};
