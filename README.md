# ShopZone — Scalable Amazon-Style MERN E-Commerce Platform

A clean, fast, full-stack Amazon-inspired marketplace built with **MongoDB / Mongoose, Express, React 19, Vite, Tailwind CSS v4, and Zustand**, pre-loaded with **1,077+ products across 28 departments**.

---

## ✨ Key Highlights

### Storefront Experience
- **Amazon-Style Navigation & Department Drawer** — Dark navy header (`#131921`), delivery location / pincode selector, department-scoped search bar with **live autocomplete** (products, brands, departments), customer notifications bell, and slide-over **All Departments** menu.
- **Scalable Faceted Catalog (`1,077+ SKUs`)** — Filter by department, customer star rating, multi-brand checkboxes, price brackets or custom min/max range, discount percentage, and in-stock status, with server-side sorting & pagination.
- **3-Column Product Detail Page** — Multi-angle gallery, brand store link, crimson deal badges, one-click promo code copy, pincode serviceability & ETA checker, Buy Box (**Add to Cart** & **Buy Now**), related items, and **5-star histogram reviews** with **Verified Purchase** badges.
- **Shopping Cart & Save for Later** — Free-shipping progress indicator (`> ₹499`), quantity controls, and persistent **Save for Later** list.
- **Checkout & Promo Engine** — Saved address book selector, server-validated promo codes (`WELCOME10`, `SAVE200`, `MEGA15`, `FREESHIP`), and Cash on Delivery (COD), UPI, or Credit/Debit Card (Luhn-validated, masked last 4).
- **Your Account & Orders** — Profile & password settings, saved address book (add/edit/delete/default), order search & status tabs, **Buy it again**, self-serve cancellation/returns, and **Printable Tax Invoice**.

### Seller Central & Admin Console (`/seller`)
- **Server-Paginated Inventory Manager** — Search, filter by department or stock health (`In Stock`, `Low Stock < 10`, `Out of Stock`), create/edit listings across all 28+ departments, and auto-generate descriptions.
- **Order Fulfillment Pipeline** — `placed → confirmed → shipped → out_for_delivery → delivered` (or `rejected` with automatic stock restoration) + instant customer notifications.
- **Returns, Refunds & Customer Support Inbox** — Review return requests (`requested → approved → refunded`) and resolve shopper support queries.

### Large-Scale Engineering
- **Compound MongoDB Indexes** — Indexed filtering & sorting across `{ category, price }`, `{ category, ratingsAvg }`, `{ category, discountPct }`, `{ brand, category }`, `{ userId, createdAt }`, and weighted full-text search.
- **Bounded In-Memory TTL/LRU Cache** — Sub-millisecond repeat reads on category trees, facet counts, deals, and autocomplete, automatically invalidated on catalog or stock mutations.
- **Concurrency-Safe Atomic Stock Reservation** — Conditional `$gte` + `$inc` atomic updates per SKU with automatic rollback compensation on partial-cart failure — prevents overselling on both standalone MongoDB and replica sets.
- **Production Hardening** — `helmet` HTTP headers, `compression` (gzip/deflate), NoSQL `$` operator sanitization, tiered rate limiting, and `/api/health` readiness probes.
- **Dual Database Mode** — Connects to **MongoDB Atlas / Replica Set** when `MONGO_URI` is set, or automatically starts a persistent embedded local store (`Backend/.data/store.json`) pre-seeded with **1,077+ products** when `MONGO_URI` is omitted.

---

## 🚀 Quick Start

### 1. Backend (`http://localhost:5000`)
```bash
cd Backend
npm install
cp .env.example .env   # Optional: add MONGO_URI for MongoDB Atlas, or leave blank for zero-config local DB
npm run dev
```

### 2. Frontend (`http://localhost:5173`)
```bash
cd Frontend
npm install
npm run dev
```

---

## 🔑 Demo Accounts (Auto-Seeded)

| Role | Email | Password |
|---|---|---|
| **Customer** | `customer@shop.com` | `customer1234` |
| **Seller** | `seller@shop.com` | `seller1234` |
| **Admin** | `admin@shop.com` | `admin1234` |

### Active Promo Codes
- `WELCOME10` — 10% instant discount (up to ₹500) on orders ≥ ₹999
- `SAVE200` — Flat ₹200 off on orders ≥ ₹1,999
- `MEGA15` — 15% off (up to ₹1,500) on orders ≥ ₹4,999
- `FREESHIP` — Free standard delivery on any order value

---

## 📡 Core API Overview (`/api`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Service health, DB mode & SKU count |
| `POST` | `/auth/register`, `/auth/login`, `/auth/logout` | Public | Cookie + Bearer session auth |
| `GET` | `/auth/me` | Auth | Current user profile & addresses |
| `GET` | `/products` | Public | Paginated & filtered catalog browse/search |
| `GET` | `/products/facets` | Public | Department counts, brand counts & price bounds |
| `GET` | `/products/suggest` | Public | Live search bar autocomplete |
| `GET` | `/products/deals` | Public | Top discounted in-stock deals |
| `GET` | `/products/seller/mine` | Seller/Admin | Server-paginated seller inventory + stock KPIs |
| `GET` | `/coupons/active`, `POST /coupons/validate` | Public | Active offers & checkout coupon validation |
| `POST` | `/orders` | Auth | Atomic stock reservation & server-verified order creation |
| `GET` | `/orders/mine`, `GET /orders/:id` | Auth | Customer orders & shipment tracking |
| `PATCH` | `/orders/:id/status` | Seller/Admin | Advance order fulfillment stage |
| `PATCH` | `/orders/:id/cancel`, `PATCH /orders/:id/return` | Auth | Self-serve cancel or 7-day return request |
| `GET` | `/reviews/product/:productId`, `POST ...` | Public / Auth | Reviews + 5-star histogram & verified-purchase flag |
| `PATCH` | `/users/profile`, `/users/address...` | Auth | Profile, password & saved address book |
| `GET` | `/notifications`, `PATCH /notifications/read` | Auth | Customer & seller order notifications |
