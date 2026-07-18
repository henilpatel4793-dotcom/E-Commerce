# 🛒 StyleNest — AI-Powered MERN E-Commerce

A full-stack e-commerce platform (like Amazon/Flipkart/Myntra) built with the **MERN stack** and **Groq AI**. Features an AI shopping assistant that can chat, recommend, search, and even place/cancel/return orders on a customer's behalf — plus a full Seller/Admin dashboard with live order automation.

---

## Table of Contents

1. [Features](#-features)
2. [Tech Stack](#-tech-stack)
3. [Project Structure](#-project-structure)
4. [Prerequisites](#-prerequisites)
5. [Getting Started](#-getting-started)
6. [Environment Variables](#-environment-variables)
7. [Demo Accounts](#-demo-accounts)
8. [Automation Features](#-automation-features)
9. [Seller / Admin Dashboard](#-seller--admin-dashboard)
10. [API Overview](#-api-overview)
11. [Frontend Routes](#-frontend-routes)
12. [Security Notes](#-security-notes)
13. [Useful Commands](#-useful-commands)
14. [Troubleshooting](#-troubleshooting)

---

## ✨ Features

- **Auth** — Register/Login/Logout with JWT in HttpOnly cookies + bcrypt password hashing (XSS-safe)
- **Roles** — Customer, Seller, Admin (role-based access on products, orders, and dashboard routes)
- **Product catalog** — Pagination, filters, sorting, categories
- **Cart & Wishlist** — Global state (Zustand)
- **Checkout** — Cash-on-Delivery with server-verified prices + stock decrement on the backend
- **Order tracking** — Order history, live status timeline, cancellation, and return/refund requests
- **Reviews & Ratings** — Per-product, auto-computed averages
- **Seller/Admin Dashboard** — Manage products, orders, returns, and customer queries (see below)
- **🤖 AI (Groq):**
  1. **Recommendations** — "You might also like" on product pages
  2. **Chat Assistant** — Floating shopping helper that can answer questions, suggest products, add to cart, and even cancel orders or start a return/refund on its own
  3. **Smart Search** — Natural-language, typo-tolerant ("cheap red shoes under 2000")
  4. **AI Descriptions** — Auto-generate product copy in the seller dashboard
- **🔄 Marketplace Automation** — an "Automatic Orders" toggle that simulates real customer activity (orders + support queries) so the dashboard updates live, without manual testing

> AI features gracefully fall back to keyword/rule-based logic if no AI API key is set — so the app runs either way.

---

## 🧱 Tech Stack

| Layer    | Tech |
|----------|------|
| Frontend | Vite + React 19, Tailwind CSS v4, Framer Motion, React Icons, Zustand, React Router 7, Axios, React Hot Toast |
| Backend  | Node.js + Express 4, Mongoose 8 |
| Database | MongoDB (local or Atlas) |
| AI       | Groq (OpenAI-compatible Chat Completions API) |
| Auth     | JWT (HttpOnly cookie) + bcrypt |
| Tooling  | Nodemon (backend dev reload), ESLint (frontend linting) |

---

## 📁 Project Structure

```
stars/
├── Backend/
│   ├── config/         # DB connection
│   ├── controllers/    # Business logic (auth, products, orders, ai, queries, simulation...)
│   ├── models/         # Mongoose schemas (User, Product, Order, Query, Review, Notification)
│   ├── routes/         # API endpoints, mounted under /api/*
│   ├── middleware/     # auth (JWT), error handling
│   ├── utils/          # token.js, groq.js (AI client), seed.js, importAmazonProducts.js
│   ├── server.js       # App entry point
│   └── .env            # Environment variables
│
└── Frontend/
    └── src/
        ├── api/         # axios client
        ├── components/  # Navbar, ProductCard, ChatWidget, SellerLayout, Footer...
        ├── pages/       # Home, ProductDetail, Cart, Checkout, SellerPortal...
        ├── store/       # Zustand stores (auth, cart, wishlist)
        └── App.jsx      # Route definitions
```

---

## ✅ Prerequisites

- **Node.js** 18+ and **npm**
- **MongoDB** — a local instance or a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas)
- *(Optional, for full AI features)* A **Groq API key** — free at [console.groq.com/keys](https://console.groq.com/keys)

---

## 🚀 Getting Started

### 1. Add your credentials
Open `Backend/.env` and fill in:
- `MONGO_URI` — your MongoDB connection string (local or Atlas)
- `AI_API_KEY` — your Groq API key
- `JWT_SECRET` — any long random string

(Full variable list in [Environment Variables](#-environment-variables) below.)

### 2. Backend
```bash
cd Backend
npm install
npm run seed     # loads demo users + sample products
npm run dev      # http://localhost:5000
```

### 3. Frontend (new terminal)
```bash
cd Frontend
npm install
npm run dev      # http://localhost:5173
```

Open **http://localhost:5173** 🎉

- Storefront: `http://localhost:5173/`
- Seller/Admin dashboard: `http://localhost:5173/seller` (requires a `seller` or `admin` account)

### Production build
```bash
cd Frontend
npm run build      # outputs static files to Frontend/dist
npm run preview    # preview the production build locally
```

---

## 🔧 Environment Variables

`Backend/.env`:

```env
# --- Server ---
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# --- Database ---
MONGO_URI=mongodb://localhost:27017/stylenest
# or an Atlas connection string:
# MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/stylenest

# --- Auth ---
JWT_SECRET=replace-with-a-long-random-string
JWT_EXPIRES_IN=7d

# --- AI (Groq, OpenAI-compatible) ---
AI_BASE_URL=https://api.groq.com/openai/v1
AI_API_KEY=your-groq-api-key
AI_MODEL=llama-3.3-70b-versatile
```

- The site **runs without `AI_API_KEY`** — AI features fall back to rule-based logic (search, suggestions, price/order-status replies keep working; only free-form generative replies are disabled).
- `CLIENT_URL` must match wherever the Vite dev server runs (used for CORS + cookies).

---

## 👤 Demo Accounts

After `npm run seed`:

| Role     | Email             | Password     |
|----------|-------------------|--------------|
| Admin    | admin@shop.com    | admin1234    |
| Seller   | seller@shop.com   | seller1234   |
| Customer | customer@shop.com | customer1234 |

Log in at `/login`, then visit `/seller` with the Admin or Seller account to reach the dashboard.

---

## 🔄 Automation Features

The dashboard's **Overview** tab has an **"Automatic Orders"** toggle that simulates a live, active marketplace — great for demos or testing the dashboard without manually placing orders.

**How it works:**
- Switching it on starts a client-side interval (every 4 seconds) calling `POST /api/simulation/step`.
- Each tick, the backend:
  - Picks a simulated customer (reuses an existing one ~65% of the time, otherwise mints a new `sim.*@stylenest.demo` account).
  - ~75% chance: places a real order against real catalog stock (decrements stock, random shipping address/status).
  - ~65% chance: generates a support query using the same AI classification logic as the live chat widget — price inquiries, product suggestions, order-status questions, and return/refund/cancellation requests (which are automatically processed — an eligible order is cancelled or a return is created — exactly like a real customer action).
- After every tick, the frontend reloads Products, Orders, Customer Queries, and Return & Refund Requests, so the whole dashboard updates live.
- Switching it off simply clears the interval — no backend cleanup needed.

Turn it on and watch **Orders**, **Pending Orders**, **Return & Refund Requests**, and **Customer Queries** populate and update in real time.

---

## 🧑‍💼 Seller / Admin Dashboard

Accessible at `/seller` for `seller` and `admin` roles (same UI, admin sees platform-wide data):

- **Overview** — revenue, pending orders, out-of-stock count, Automatic Orders toggle
- **Products** — add/edit/delete, with AI-generated descriptions
- **Orders** — a dedicated **Pending Orders** section (orders still needing Accept/Reject) above the full order list
- **Return & Refund Requests** — approve, reject, or mark refunds as completed
- **Customer Queries** — every AI-assistant conversation, with urgency/priority scoring, customer feedback, and a **Mark as Done** button that removes a resolved query from the list
- Sidebar: active tab shown in white text on a highlighted background, inactive tabs in black, hand-cursor on hover

---

## 🔌 API Overview

All endpoints are prefixed with `/api`. Protected routes require a valid JWT (httpOnly cookie, set on login/register).

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/auth/register` · `/login` · `/logout` | Public | Auth |
| GET  | `/auth/me` | Authenticated | Current user |
| GET  | `/products` | Public | List (pagination/filter/sort) |
| GET  | `/products/:id` | Public | Single product |
| GET  | `/products/seller/mine` | Seller/Admin | Products owned by seller |
| POST/PUT/DELETE | `/products`, `/products/:id` | Seller/Admin | Manage products |
| POST | `/orders` | Authenticated | Place COD order |
| GET  | `/orders/mine` | Authenticated | My orders |
| GET  | `/orders/seller/incoming` | Seller/Admin | All incoming orders |
| PATCH | `/orders/:id/status` | Seller/Admin | Accept / reject / advance status |
| PATCH | `/orders/:id/cancel` | Authenticated | Cancel an eligible order |
| PATCH | `/orders/:id/return` | Authenticated | Request return/refund |
| GET  | `/orders/admin/returns` | Seller/Admin | All return/refund requests |
| PATCH | `/orders/:id/return-status` | Seller/Admin | Approve / reject / mark refunded |
| POST | `/reviews/product/:id` | Authenticated | Add review |
| GET  | `/queries` | Seller/Admin | Customer Queries dashboard list |
| PATCH | `/queries/:id/feedback` | Public (chat widget) | Customer rates an AI answer |
| PATCH | `/queries/:id/resolve` | Seller/Admin | Mark a query as done |
| POST | `/ai/recommendations` | Public | AI "you might also like" |
| POST | `/ai/search` | Public | AI smart search |
| POST | `/ai/chat` | Optional-auth | AI shopping assistant |
| POST | `/ai/describe` | Seller/Admin | AI product description |
| POST | `/simulation/step` | Seller/Admin | One tick of the Automatic Orders simulation |
| GET  | `/health` | Public | Health check |

---

## 🗺️ Frontend Routes

| Path | Page |
|------|------|
| `/` | Home |
| `/products`, `/category/:category` | Product listing |
| `/product/:id` | Product detail |
| `/search` | Search results |
| `/cart` | Cart |
| `/checkout` | Checkout (authenticated) |
| `/order-success/:id` | Order confirmation |
| `/orders`, `/order/:id` | Order history & tracking (authenticated) |
| `/wishlist` | Wishlist (authenticated) |
| `/login`, `/register` | Auth |
| `/seller` | Seller/Admin dashboard |

---

## 🔐 Security Notes

- Passwords hashed with bcrypt, never returned to client
- JWT stored in an HttpOnly cookie (not accessible to JS)
- Login rate-limited + global API rate limit + AI-route rate limit
- Order prices verified server-side (frontend totals never trusted)
- Stock decremented server-side on order placement, guarding against overselling

---

## 📜 Useful Commands

**Backend**
```bash
npm run dev              # start with nodemon (auto-reload)
npm start                # start with plain node
npm run seed              # seed demo users, products, reviews
npm run import:products   # import Amazon-style product data
```

**Frontend**
```bash
npm run dev       # start Vite dev server
npm run build     # production build → Frontend/dist
npm run preview   # preview the production build
npm run lint       # run ESLint
```

---

## 🩺 Troubleshooting

- **"MONGO_URI missing" / DB not connecting** — check `Backend/.env` has a valid `MONGO_URI` and MongoDB is running/reachable.
- **CORS or cookie/login issues** — make sure `CLIENT_URL` in `Backend/.env` exactly matches the frontend URL (protocol + host + port).
- **AI features returning generic/fallback answers** — expected if `AI_API_KEY` isn't set; add a valid Groq key for full generative responses.
- **Port already in use** — change `PORT` in `Backend/.env`, or stop whatever else is using port 5000/5173.
- **Simulation toggle doing nothing** — requires a logged-in `seller`/`admin` account and a connected MongoDB (it writes real orders/queries).

---
Built with the MERN stack + Groq AI.