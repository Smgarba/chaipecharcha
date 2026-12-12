# Cloud Kitchen Management System (Full-Stack ERP + Separate Customer Storefront)

A complete, production-ready **Cloud Kitchen Management System** designed so that **heavy Admin ERP & analytics code does NOT load on the Customer Storefront** (`/`) and **customer shopping cart/storefront code does NOT bloat the Admin ERP** (`/admin`).

## Architecture & Separate Entry Routes
* **Customer Storefront (`/`)**: Lightweight, fast-loading ordering app with menu browsing, veg/non-veg & meal-slot/night-menu filters, food variants/add-ons, coupons, live kitchen open/auto-close status, cart drawer, checkout, and real-time order tracking.
* **Dedicated Admin ERP (`/admin` & `/admin/login`)**: Lazy-loaded (`React.lazy` + `Suspense`) only when navigating to `/admin`, keeping `/` bundle light and fast. Includes:
  1. **Dashboard** (Revenue, Total/Pending/Preparing/Completed/Cancelled orders, AOV, Estimated Net Profit, Total & Repeat Customers, Recharts analytics, Hourly/Peak-hour sales, Top-selling items, Low-stock alerts, Recent orders, Kitchen performance, Date filters: Today, Yesterday, Last 7 Days, Last 30 Days, Custom Range).
  2. **Live Orders** (Own Website, Zomato, Swiggy, Manual/POS; all 10 statuses; real-time Socket.IO alerts + Web Audio sound alert; Accept/Reject with reason; preparation & ETA timer; refund tracking; full audit log of status changes).
  3. **Kitchen Display (KDS)** (3 columns: *New Orders*, *Preparing*, *Ready*; order number, items, quantity, special instructions, received time, live prep timer, priority badge, visual delay warning, one-click stage updates).
  4. **Menu Management** (Full CRUD for Food Items & Categories; veg/non-veg, prices, prep time, portion size, SKU, food cost, profit margin, variants, add-ons, combos, scheduled availability for Breakfast/Lunch/Dinner/Night + day/time windows, Out of Stock toggle, bulk price update).
  5. **Inventory & Recipes** (Rice, Flour, Vegetables, Oil, Spices, Milk, Packaging, Raw Materials; purchase stock, stock adjustment, expiry & wastage tracking, supplier records, valuation, recipe-linked ingredient consumption on order completion with duplicate-deduction lock & negative-stock protection).
  6. **Night Operations** (Dedicated night shift timings e.g. 8 PM to 5 AM, auto-open/auto-close schedules, temporary kitchen pause, rush-hour prep settings, night menu activation, night shift staff & night-wise sales/orders analytics).
  7. **Customers (CRM)** (Profiles, mobile numbers, order history, total spend, repeat tracking, ratings/reviews, complaints, loyalty points, coupon history, segmentation).
  8. **Delivery Management** (Self-delivery & third-party partners, assign partner, pickup/delivery timestamps, charges, failed deliveries, performance & history).
  9. **Staff Management & RBAC** (Roles: Super Admin, Owner, Manager, Kitchen Manager, Chef, Delivery Staff, Accountant; permissions matrix, attendance, shifts, salary records, activity logs).
  10. **Suppliers** (Vendor directory, categories, payment terms, purchase orders & history).
  11. **Offers & Coupons** (Flat, Percentage, BOGO, Combo, Min Order Value, Max Discount, First-order flag, time/expiry rules, usage limits, performance).
  12. **Finance & Expenses** (Gross sales, net sales, food cost, packaging, delivery expense, platform commissions, salaries, rent, electricity, marketing, refunds, taxes, other expenses; gross/net profit, margin, food cost %, AOV; daily/weekly/monthly reports).
  13. **Reports & Analytics** (Daily sales, monthly revenue, order performance, best/least-selling items, item-wise profit, retention, peak hours, cancellation analysis, inventory consumption, wastage, staff performance, expenses + **CSV/Excel & Printable PDF** export).
  14. **Platform Integrations** (Zomato, Swiggy, Own Website, Payment Gateway, WhatsApp Notifications — connection status, API config status, last sync time, error logs, settings, adapter architecture that never fakes live external POS sync without credentials).
  15. **Notifications** (New orders, order delays, low inventory, out-of-stock, payment failures, refunds, staff activity, daily summary + configurable sound alerts).
  16. **Settings** (Business name, logo, address, contact, FSSAI, GST, bank details, operating hours, tax, payment, invoice, notification preferences, security).

## Quick Start (Local Development)
1. Copy `.env.example` to `.env` and `client/.env.example` to `client/.env` (and `server/.env.example` to `server/.env`).
2. Ensure MongoDB is running locally (or set `MONGODB_URI` to MongoDB Atlas).
3. Install dependencies:
   ```bash
   cd server && npm install
   cd ../client && npm install
   cd .. && npm install
   ```
4. Seed demo data and start both Backend & Frontend:
   ```bash
   cd server && npm run seed
   cd .. && npm run dev
   ```
5. Open:
   * Customer Storefront: `http://localhost:5173/`
   * Admin ERP Panel: `http://localhost:5173/admin` (Default Demo Admin PIN: `2468` or Email: `owner@cloudkitchen.in` / Password: `Admin@123`)
