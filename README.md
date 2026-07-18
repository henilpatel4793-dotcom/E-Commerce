# 🛒 StyleNest — AI-Powered MERN E-Commerce

A full-stack e-commerce platform (like Amazon/Flipkart/Myntra) built with the **MERN stack** and **Groq AI**. Features AI recommendations, a smart shopping assistant, typo-tolerant smart search, and AI-generated product descriptions.

## ✨ Features

- **Auth** — Register/Login/Logout with JWT in HttpOnly cookies + bcrypt (XSS-safe)
- **Roles** — Customer, Seller, Admin (row-level security on products & orders)
- **Product catalog** — Pagination, filters, sorting, categories
- **Cart** — Global state (Zustand) persisted to localStorage
- **Checkout** — Cash-on-Delivery with server-verified prices + atomic stock decrement (transaction)
- **Reviews & Ratings** — Per-product, auto-computed averages
- **Wishlist** — Save favourites
- **Seller Dashboard** — Add/manage products
- **🤖 AI (Groq):**
  1. **Recommendations** — "You might also like" on product pages
  2. **Chat Assistant** — Floating HomeBot shopping helper
  3. **Smart Search** — Natural-language, typo-tolerant ("cheap red shoes under 2000")
  4. **AI Descriptions** — Auto-generate product copy in the seller dashboard

> AI features gracefully fall back to keyword logic if no `GROQ_API_KEY` is set — so the app runs either way.

## 🧱 Tech Stack

| Layer    | Tech |
|----------|------|
| Frontend | Vite + React 19, Tailwind CSS v4, Framer Motion, React Icons, Zustand, React Router |
| Backend  | Node.js + Express, Mongoose |
| Database | MongoDB Atlas |
| AI       | Groq (Llama 3.3) — OpenAI-compatible |
| Auth     | JWT (HttpOnly cookie) + bcrypt |

## 📁 Structure

```
Personal Project/
├── backend/        # Express API
│   ├── config/     # DB connection
│   ├── controllers/# Business logic
│   ├── models/     # Mongoose schemas
│   ├── routes/     # API endpoints
│   ├── middleware/ # auth, errors
│   ├── utils/      # token, groq, seed
│   └── server.js
└── frontend/       # Vite React app
    └── src/
        ├── api/        # axios client
        ├── components/ # Navbar, ProductCard, ChatWidget...
        ├── pages/      # Home, ProductDetail, Cart, Checkout...
        └── store/      # Zustand (auth, cart)
```

## 🚀 Getting Started

### 1. Add your credentials
Open `backend/.env` and fill in:
- `MONGO_URI` — your MongoDB Atlas connection string
- `GROQ_API_KEY` — get a free key at https://console.groq.com/keys
- `JWT_SECRET` — any long random string

### 2. Backend
```bash
cd backend
npm install
npm run seed     # loads demo users + sample products
npm run dev      # http://localhost:5000
```

### 3. Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

Open **http://localhost:5173** 🎉

## 👤 Demo Accounts (after `npm run seed`)

| Role     | Email             | Password     |
|----------|-------------------|--------------|
| Admin    | admin@shop.com    | admin1234    |
| Seller   | seller@shop.com   | seller1234   |
| Customer | customer@shop.com | customer1234 |

## 🔌 API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` · `/login` · `/logout` | Auth |
| GET  | `/api/products` | List (pagination/filter/sort) |
| GET  | `/api/products/:id` | Single product |
| POST | `/api/orders` | Place COD order |
| GET  | `/api/orders/mine` | My orders |
| POST | `/api/reviews/product/:id` | Add review |
| POST | `/api/ai/recommendations` | AI "you might also like" |
| POST | `/api/ai/search` | AI smart search |
| POST | `/api/ai/chat` | AI shopping assistant |
| POST | `/api/ai/describe` | AI product description (seller) |

## 🔐 Security Notes
- Passwords hashed with bcrypt, never returned to client
- JWT stored in HttpOnly cookie (not accessible to JS)
- Login rate-limited (5 attempts / 10 min) + global + AI rate limits
- Order prices verified server-side (frontend totals never trusted)
- Stock decremented inside a MongoDB transaction (inventory concurrency safe)

---
Built with the MERN stack + Groq AI.
