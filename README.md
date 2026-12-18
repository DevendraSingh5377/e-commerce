# 🏸 Badminton Store

A full-stack badminton e-commerce web application built with **React, Node.js, Express, and MongoDB**.

## ✨ Features

* 🛍️ Browse badminton products with server-side pagination, search, filters, and sorting
* 🧩 Product variants (weight, grip size, size, color, tension) and technical specifications
* 📦 Atomic inventory management with stock validation, cancellation restore, and low-stock alerts
* ⭐ Product detail pages with verified-buyer reviews and rating breakdowns
* ❤️ Wishlist with live product-card sync & move-to-cart
* ⚖️ Side-by-side product comparison (up to 4 products)
* 🛒 Shopping cart, coupons, address book & Razorpay / COD checkout
* 🛠️ Admin dashboard, paginated management tables & inventory restock tools

## 🛠️ Tech Stack

**Frontend:** React, Vite, React Router, Axios, Framer Motion, CSS

**Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT

**Services:** MongoDB Atlas / Local MongoDB, ImageKit, Razorpay

## 🚀 Run Locally

1. Configure environment variables:
   - Copy `backend/.env.example` to `backend/.env` and fill in your credentials (`PORT=5000`, `FRONTEND_URL=http://localhost:5173`, `MONGODB_URI`, `JWT_SECRET`, `IMAGEKIT_*`, `RAZORPAY_*`).
   - Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000`).

2. Install dependencies:

```bash
cd backend && npm install
cd ../frontend && npm install
```

3. Run both **backend** (`http://localhost:5000`) and **frontend** (`http://localhost:5173`) together from the project root:

```bash
npm run dev
```

Or run them in separate terminals:

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

⚠️ **Never commit `.env` files or secret keys to GitHub.**
