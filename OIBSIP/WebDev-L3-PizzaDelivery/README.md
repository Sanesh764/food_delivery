# Forno & Foglia — Full-Stack Pizza Delivery Application (OIBSIP Level 3)

A full-stack pizza delivery web application featuring an **Editorial Italian Pizzeria** storefront, a custom pizza builder, Razorpay test-mode checkout with transactional inventory deduction, live 3-stage order tracking, and an admin operations portal.

---

## Customer Features

- **Account Security**: Registration with 24-hour single-use email verification, JWT sign-in, and 15-minute single-use forgot/reset password flow.
- **Pizza Menu & Custom Builder**: Browse available menu pizzas (`GET /api/pizzas`) or craft a custom pie from live inventory (**5 Bases, 5 Sauces, 5 Cheeses, 10 Vegetables**) with real-time price preview.
- **Cart & Checkout**: Persistent `localStorage` cart supporting both menu and custom pizzas, server-authoritative order creation (`POST /api/orders`), and Razorpay test-mode checkout (`order → verify → confirm → finalize`).
- **Order History & Live Tracking**: Paginated order history (`/orders`) and 3-stage progress tracking (`/orders/:id`) with 10-second polling (`Order Received → In Kitchen → Sent to Delivery`).

## Admin Features

- **Separate Operations Portal (`/admin/login`)**: Role-gated admin login (no public admin registration).
- **Operations Overview (`/admin`)**: Live inventory count, low-stock alerts, total orders, and pending payment count.
- **Inventory Management (`/admin/inventory`)**: Category, search, and low-stock filtering; add new ingredients; manual stock updates (`PATCH /api/inventory/:id/stock`).
- **Order Management (`/admin/orders`)**: Paginated order ledger with status/payment filters and sequential paid-order status advancement.
- **Automated Low-Stock Alerts**: `node-cron` scheduler (`backend/jobs/lowStockScheduler.js`) sends HTML/text alerts via Nodemailer when stock drops below `lowStockThreshold`.

---

## Tech Stack

- **Frontend**: React 19, Vite 8, JavaScript (JSX), Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, Axios, Lucide React, Oxlint
- **Backend**: Node.js (ESM), Express 5, Mongoose 9, MongoDB (Replica Set), JWT (`jsonwebtoken`), `bcryptjs`, `razorpay`, `nodemailer`, `node-cron`

---

## Architecture Overview

```text
food_delivery/
├── backend/
│   ├── config/          # MongoDB connection, Nodemailer SMTP, Razorpay test client
│   ├── controllers/     # auth, pizza, inventory, order, payment controllers
│   ├── jobs/            # node-cron low-stock alert scheduler
│   ├── middleware/      # JWT protect & adminOnly guards
│   ├── modules/         # Mongoose schemas (User, Pizza, Inventory, Order)
│   ├── routes/          # Express route definitions (/api/*)
│   ├── scripts/         # seedDemoData.js & migrateLegacyEmailVerified.js
│   ├── services/        # Email templates & low-stock alert runner
│   └── index.js         # Express entry point
├── frontend/
│   ├── docs/            # FRONTEND_DESIGN_SYSTEM.md & IMAGE_SOURCES.md
│   ├── public/images/   # Local pizza photography
│   ├── src/
│   │   ├── api/         # Axios client & domain API wrappers
│   │   ├── components/  # Storefront, auth, pizza, order, admin UI components
│   │   ├── context/     # AuthContext & CartContext
│   │   ├── pages/       # Customer & Admin pages
│   │   ├── routes/      # GuestRoute, CustomerRoute, AdminRoute
│   │   └── utils/       # Storage, mappers, status helpers, Razorpay loader
│   └── tests/           # Node built-in test suites (node --test)
└── docs/
    └── OIBSIP_REQUIREMENTS_AUDIT.md
```

---

## Setup & Configuration

### 1. MongoDB Replica Set Requirement
Payment finalization (`POST /api/payments/razorpay/finalize`) uses **MongoDB multi-document transactions** to atomically deduct custom pizza ingredient stock and mark orders as paid. Your MongoDB instance must run as a replica set (e.g., `?replicaSet=rs0` in `MONGODB_URL`).

### 2. Environment Variables
Copy `backend/.env.example` to `backend/.env` and fill in your own values (never commit `.env`):

```env
PORT=8080
MONGODB_URL=mongodb://localhost:27017/food_app?replicaSet=rs0
JWT_SECRET=replace_with_a_strong_secret
JWT_EXPIRES_IN=1d

# Razorpay Test Mode (must start with rzp_test_)
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_secret

# Gmail / SMTP Configuration (e.g., Gmail App Password on port 587)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=your_email@gmail.com
ADMIN_NOTIFICATION_EMAIL=admin@example.com

LOW_STOCK_CRON_SCHEDULE=*/5 * * * *
FRONTEND_URL=http://localhost:5173

# Safe Demo Seeding (keep false in normal operation)
SEED_DEMO_DATA=false
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
```

### 3. Install & Run

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (in a separate terminal; Vite proxies /api -> http://localhost:8080)
cd frontend
npm install
npm run dev
```

### 4. Seed Demo Data & Optional Admin Account
```bash
cd backend
# Seeds menu pizzas + 25 ingredients (5 bases, 5 sauces, 5 cheeses, 10 vegetables)
SEED_DEMO_DATA=true npm run seed:demo

# Optional: also create an initial admin account (never promotes existing customers)
SEED_DEMO_DATA=true SEED_ADMIN_EMAIL=admin@example.com SEED_ADMIN_PASSWORD=StrongPassword123 npm run seed:demo
```

---

## API Overview

| Group | Endpoints |
| --- | --- |
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/verify-email`, `POST /api/auth/resend-verification`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` |
| Pizzas | `GET /api/pizzas`, `POST /api/pizzas` (Admin) |
| Inventory | `GET /api/inventory/options`, `GET /api/inventory` (Admin), `GET /api/inventory/low-stock` (Admin), `POST /api/inventory` (Admin), `PATCH /api/inventory/:id/stock` (Admin) |
| Orders | `POST /api/orders` (Customer), `GET /api/orders/my-orders` (Customer), `GET /api/orders/my-orders/:id` (Customer), `GET /api/orders/admin/all` (Admin), `PATCH /api/orders/admin/:id/status` (Admin) |
| Payments | `POST /api/payments/razorpay/order`, `POST /api/payments/razorpay/verify`, `POST /api/payments/razorpay/confirm`, `POST /api/payments/razorpay/finalize` |

---

## Testing & Validation

```bash
# Frontend unit & integration tests
cd frontend
node --test tests/*.test.mjs

# Frontend lint & production build
npm run lint
npm run build
```
