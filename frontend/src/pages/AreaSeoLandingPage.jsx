import { Link } from "react-router-dom";
import { Clock, MapPin } from "lucide-react";
import { StoreFooter } from "../components/StoreFooter.jsx";
import { SeoHead } from "../components/SeoHead.jsx";
import { useStoreBootstrap } from "../context/ThemeContext.jsx";
const AREAS = {
  "vijay-nagar": {
    slug: "vijay-nagar",
    name: "Vijay Nagar & Scheme 54",
    headline: "Late-Night Kulhad Chai Delivery in Vijay Nagar, Indore (10 PM \u2013 4 AM)",
    eta: "18 \u2013 24 mins",
    spots: "Meghdoot Garden, Brilliant Sapphire, Sayaji Square, Scheme 54 & 78 offices and hostels."
  },
  bhawarkuan: {
    slug: "bhawarkuan",
    name: "Bhawarkuan & Student Hostels",
    headline: "Midnight Hostel Study Chai & Tadka Maggi in Bhawarkuan, Indore",
    eta: "20 \u2013 28 mins",
    spots: "Vishnupuri iBus Stop, Holkar Science College Gate, DAVV Takshashila, Bhanwarkuan coaching lanes."
  },
  sarafa: {
    slug: "sarafa",
    name: "Sarafa & Old Palasia",
    headline: "Authentic Indori Poha, Kesar Flasks & Bun Maska near Sarafa & Palasia",
    eta: "22 \u2013 30 mins",
    spots: "Sarafa Bazar night stretch, Rajwada, Saket, 56 Dukaan, and Old Palasia coworking studios."
  }
};
function AreaSeoLandingPage({ areaKey }) {
  const info = AREAS[areaKey];
  const { menuItems } = useStoreBootstrap();
  return <div className="min-h-screen bg-[#FAF7F2] dark:bg-stone-950">
      <SeoHead
    title={`${info.name} Late-Night Chai Delivery | Chai Pe Charcha ITN Indore`}
    description={`${info.headline}. Delivering piping hot kulhad chai, bun maska, and Indori poha in ${info.eta} across ${info.spots}`}
    keywords={`late night chai ${info.name}, indore midnight chai delivery, ${info.slug} chai tapri, chai pe charcha itn`}
    canonicalPath={`/indore/${info.slug}`}
    schema={{
      "@context": "https://schema.org",
      "@type": "FoodEstablishment",
      name: `Chai Pe Charcha ITN \u2014 ${info.name}`,
      description: info.headline,
      areaServed: info.name,
      servesCuisine: ["Indian", "Tea", "Late-Night Snacks"],
      priceRange: "\u20B9"
    }}
  />
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-amber-800 dark:text-amber-400">
          <MapPin className="h-3.5 w-3.5" />
          Indore Late-Night Zone · {info.name}
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-stone-900 sm:text-4xl dark:text-stone-100">
          {info.headline}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          Delivering piping hot clay kulhad chai, thermal 500ml flasks, bun maska, and Indori jeeravan poha to {info.spots}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Clock className="h-4 w-4 text-amber-700" />
            Average Delivery: <span className="font-mono">{info.eta}</span>
          </div>
          <span className="text-stone-300">|</span>
          <div className="text-xs text-stone-600 dark:text-stone-400">
            Free delivery on orders ₹299+ · Direct UPI &amp; COD supported
          </div>
          <Link
    to="/"
    className="ml-auto rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
  >
            Order Now from Menu
          </Link>
        </div>

        <h2 className="mt-10 font-display text-2xl font-bold text-stone-900 dark:text-stone-100">
          Popular Tonight in {info.name}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {menuItems.slice(0, 3).map((item) => <div key={item.id} className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <p className="text-xs font-semibold text-amber-700">{item.category}</p>
              <h3 className="mt-1 font-bold">{item.name}</h3>
              <p className="mt-1 text-xs text-stone-500">{item.description}</p>
              <p className="mt-3 font-mono text-sm font-bold">₹{item.price}</p>
            </div>)}
        </div>
      </div>
      <StoreFooter />
    </div>;
}
export {
  AreaSeoLandingPage
};
