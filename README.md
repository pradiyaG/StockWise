# StockWise – Intelligent Inventory Management System

Full-stack inventory platform with React frontend, Node.js/Express backend, and MongoDB.

## Features

### Compulsory (Core Engineering)
- **Authentication & Authorization** – JWT auth, role-based access (admin / manager / staff / viewer), permission flags
- **Database Relationships** – Products ↔ Categories, Suppliers, Transactions, Approvals, AuditLogs, Forecasts, Alerts
- **Inventory Transactions** – in / out / adjustment / transfer / return / damage with full history
- **Stock Validation** – available quantity checks, reserved stock, insufficient-stock errors
- **Reconciliation** – physical count vs system quantity with variance handling
- **Approval Workflow** – high-value / large adjustments / damage require manager/admin approval
- **Audit Logs** – automatic logging of mutations, logins, approvals
- **API Integration** – clean REST API with `/api/docs` endpoint
- **Security & Error Handling** – helmet, CORS, express-validator, centralized error handler, bcrypt passwords
- **Automated Testing** – structure ready (seed + scripts)

### Creative Differentiators
- **Inventory Health Score** (0–100) – stock level, stockout history, demand volatility, turnover
- **Smart Reorder Recommendations** – demand × lead time + safety stock
- **Demand Forecasting** – exponential smoothing
- **Stockout Prediction** – days-of-cover based horizon forecasts
- **Anomaly Detection** – statistical outliers on transaction quantities
- **AI Inventory Assistant** – natural language queries for stock insights
- **Barcode / QR Lookup** – scan or type barcode/SKU for quick stock adjustments

### Professional Finish
- Premium responsive dashboard (dark / light themes)
- Interactive analytics (Recharts)
- API documentation endpoint
- Clean system architecture
- Production-ready project structure + seed data + README

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 18, Vite, React Router, Axios, Recharts, Lucide icons |
| Backend  | Node.js, Express, Mongoose, JWT, bcrypt, Helmet, node-cron |
| Database | MongoDB                             |

## Prerequisites

- Node.js 18+
- MongoDB running locally (or Atlas URI)
- npm or yarn

## Quick Start

### 1. Backend

```bash
cd backend
cp .env.example .env          # edit if needed
npm install
npm run seed                  # creates demo data + users
npm run dev                   # http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

### 3. Pick a category and log in

The app opens on a **store category page** (Grocery, Bakery, Electronics, Pharmacy, Clothing, Hardware,
Stationery, Restaurant, Other). Choosing a category takes you to that category's own login, and after
signing in you land in a workspace themed for that kind of store (colours, wording, menu and features:
e.g. Pharmacy → teal, "Medicines", Expiry Watch; Electronics → indigo, "Devices").

Each category has its own demo account (`<category>@stockwise.com` / `<category>123`):

| Category    | Email                      | Password       |
|-------------|----------------------------|----------------|
| Grocery     | grocery@stockwise.com      | grocery123     |
| Bakery      | bakery@stockwise.com       | bakery123      |
| Electronics | electronics@stockwise.com  | electronics123 |
| Pharmacy    | pharmacy@stockwise.com     | pharmacy123    |
| Clothing    | clothing@stockwise.com     | clothing123    |
| Hardware    | hardware@stockwise.com     | hardware123    |
| Stationery  | stationery@stockwise.com   | stationery123  |
| Restaurant  | restaurant@stockwise.com   | restaurant123  |

A login only works from its own category page. New owners register from the category page, which also
creates their store with that category's starter categories and units. If an account has several branches
of one category, **Switch branch** in the sidebar lists them. Each store has its own products, categories,
suppliers, transactions, approvals, alerts and audit logs.

To change a category's look, wording or features, edit `frontend/src/config/storeThemes.js` and the
`[data-store='...']` palettes in `frontend/src/index.css`.

Products page: tabs for **All / In stock / Low stock / Out of stock / Expiring soon**, category filter, search.

## API Overview

Base URL: `http://localhost:5000/api`

- `POST /auth/register` (needs `storeType`) · `POST /auth/login` (send `storeType`) · `GET /auth/me`
- `GET/POST /products` · `GET/PUT/DELETE /products/:id` · `GET /products/barcode/:code` · `POST /products/:id/reconcile`
- `GET/POST /transactions` · `POST /transactions/:id/approve`
- `GET /analytics/dashboard` · `/health` · `/reorder` · `/forecast/:productId` · `/stockouts` · `/anomalies` · `/alerts` · `/approvals` · `/audit-logs`
- `POST /analytics/assistant` – AI chat
- `GET /api/docs` – endpoint list
- `GET /stores?type=` · `POST /stores` · `GET /stores/types` – owner's stores; every other route needs header `X-Store-Id`
- `GET /api/health` – health check

## Project Structure

```
stockwise/
├── backend/
│   ├── src/
│   │   ├── config/          # DB + env
│   │   ├── models/          # User, Product, Transaction, Approval, AuditLog, Forecast, Alert...
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/      # auth, audit, validate, errorHandler
│   │   ├── services/        # inventoryService, analyticsService
│   │   ├── utils/seed.js
│   │   └── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/      # Layout, Assistant
│   │   ├── context/         # Auth, Theme
│   │   ├── pages/           # Dashboard, Products, Transactions, ...
│   │   └── ...
│   └── package.json
└── README.md
```

## Environment Variables (backend/.env)

```
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/stockwise
JWT_SECRET=your_secret_here
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
```

## License

MIT
