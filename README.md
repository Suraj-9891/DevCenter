# HubCenter (DevCenter) — Cold-Chain Medical Logistics & Fleet Operations PWA

A full-stack healthcare logistics, cold-chain pharmacy governance, prescription compliance, and last-mile fleet dispatch platform built with **React 19**, **Vite + Workbox PWA**, **Tailwind CSS v4**, **Node.js / Express 5**, **MongoDB / Mongoose 9**, and **Razorpay HMAC verification**.

---

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Role-Based Portal Architecture](#role-based-portal-architecture)
3. [End-to-End Dispatch, Cold-Chain & Payment Flow](#end-to-end-dispatch-cold-chain--payment-flow)
4. [Offline Field Sync Workflow](#offline-field-sync-workflow)
5. [Platform Capabilities Across Modules](#platform-capabilities-across-modules)
6. [Tech Stack](#tech-stack)
7. [Project Structure](#project-structure)
8. [Environment Variables](#environment-variables)
9. [Quick Start & Local Development](#quick-start--local-development)
10. [Production Build & Deployment](#production-build--deployment)

---

## System Architecture

```mermaid
flowchart TB
  subgraph Client["Frontend Layer (client-new — React 19 + Vite PWA)"]
    Landing["Public Landing & Storefront\n(/, /catalog, /request-order, /track, /help)"]
    AdminUI["Admin & Pharmacist Command Workspace\n(/admin/* — Collapsible Left Sidebar)"]
    RiderUI["Delivery Partner Field App\n(/delivery/* — Sidebar + 5-Tab Bottom Dock)"]
    Redux["Redux Toolkit Store (authSlice)"]
    OfflineQ["Workbox Service Worker + Offline Action Queue"]
  end

  subgraph Gateway["API & Event Layer (server — Express 5)"]
    Security["Security Headers + Rate Limiter + Audit Logger"]
    AuthMW["JWT Protect & Role Guard Middleware"]
    Controllers["Domain Controllers (Auth, Orders, Delivery, Inventory, Pharmacy QA, Treasury)"]
    SSE["Real-Time SSE Event Bus\n(/api/events/stream)"]
  end

  subgraph Data["Persistence & Integrations"]
    Mongo["MongoDB Atlas / Mongoose 9\n(45+ Operational & Compliance Schemas)"]
    Razorpay["Razorpay Gateway + Server HMAC-SHA256 Signatures"]
    Webhooks["Outbound Signed Webhook Dispatcher"]
  end

  Landing --> Controllers
  AdminUI --> Redux --> AuthMW --> Controllers
  RiderUI --> OfflineQ --> AuthMW
  Controllers --> Security
  Controllers <--> Mongo
  Controllers <--> Razorpay
  Controllers --> SSE --> AdminUI
  Controllers --> SSE --> RiderUI
  Controllers --> Webhooks
```

---

## Role-Based Portal Architecture

```mermaid
flowchart LR
  Root["/ (SaaS Landing Page)"] --> PublicCatalog["/catalog\nPublic Live SKU Storefront"]
  Root --> RequestOrder["/request-order\nPatient & Clinic Delivery Intake"]
  Root --> Track["/track/:orderId\nLive Shipment + ADR + Consult + Tax Receipt"]
  Root --> Help["/help\nCold-Chain & SLA FAQ"]
  Root --> Login["/login\nJWT Portal Authentication"]

  Login -->|role: admin| AdminShell["AdminShell\nFixed Sidebar + Command Palette (Ctrl+K)"]
  Login -->|role: delivery| DeliveryShell["DeliveryShell\nCollapsible Sidebar + 5-Tab Mobile Dock"]

  AdminShell --> Ops["Operations\nDashboard, Orders, Planner, Auto-Routing, Radar, STAT, SOS"]
  AdminShell --> Pharma["Pharmacy & Cold-Chain\nRx Vault, Schedule-X, Cold Storage, Cooling Prep, Recalls, ADR, Consults"]
  AdminShell --> FleetFin["Fleet & Finance\nSettlements, B2B Credit, Tax Statements, Rentals, CAPA, Credentials, Power Log"]

  DeliveryShell --> RiderWork["Rider Execution\nField Dashboard, Runsheet Route, Active Orders, Box Temp, COD Deposits, Field Float"]
```

---

## End-to-End Dispatch, Cold-Chain & Payment Flow

```mermaid
sequenceDiagram
  autonumber
  actor Patient as Patient / Clinic
  actor Admin as Hub Admin / Pharmacist
  participant API as Express API + SSE
  participant DB as MongoDB
  actor Rider as Delivery Partner (PWA)
  participant Rzp as Razorpay

  Patient->>API: POST /api/orders/public-request (or Admin POST /api/orders)
  API->>DB: Store Order (coldChain, Rx, clinicalUrgency, 6-digit OTP)
  API-->>Admin: SSE broadcast (order:created)

  Admin->>API: PUT /api/orders/:orderId/rx-verify & /seal
  API->>DB: Record Pharmacist approval & tamper-evident sealNumber
  Admin->>API: PUT /api/orders/assign (or /auto-assign)
  API-->>Rider: Notification + SSE update (order:assigned)

  Rider->>API: POST /api/delivery/notify-arrival ("Arriving in 5 mins")
  alt Online Payment
    Patient->>Rzp: Complete Razorpay Checkout
    Rzp-->>API: Verify HMAC-SHA256 signature
  else OTP + Cash on Delivery
    Rider->>API: POST /api/delivery/verify (6-digit OTP + deliveryTempC + Geo-POD)
  end

  API->>DB: Update Order Delivered + DeliveryRecord + Excursion Check (2-8°C)
  API-->>Patient: Live Milestone + GST/TPA E-Receipt (/track)
  Rider->>API: POST /api/delivery/cod-deposits
  Admin->>API: PUT /api/delivery/cod-deposits/:id/verify & Settle Ledger
```

---

## Offline Field Sync Workflow

```mermaid
flowchart LR
  Field["Rider Offline in Hospital Basement"] --> Queue["offlineQueue.js\nQueues Status / Temp / POD Actions"]
  Queue --> Inspect["Sync Queue Inspector Drawer\n(/delivery dashboard)"]
  Inspect -->|Connectivity Restored| Flush["Automatic / Manual Queue Replay"]
  Flush --> API["Express API + Reconcile Order Timeline"]
```

---

## Platform Capabilities Across Modules

| Domain | Key Features & Routes |
| :--- | :--- |
| **Public Portals** | SaaS Landing Page (`/`), Live Medicine Catalog (`/catalog`), Self-Serve Order Request (`/request-order`), Real-Time Order Tracker with Support Tickets / ADR / Pharmacist Callback / GST Receipt (`/track`), Help Center (`/help`) |
| **Dispatch & Logistics** | Orders Workbench (`/admin/orders`), Clinical Urgency Fast-Track (`Routine` / `Post-Surgery` / `ICU / Emergency` / `Maternity`), 7-Day Capacity Planner (`/admin/planner`), Smart Auto-Routing Rules (`/admin/automation`), Inter-Hub Stock Transfers (`/admin/transfers`), Live Fleet Radar (`/admin/live-map`), STAT Relay (`/admin/stat-relay`), Medical Equipment Rentals (`/admin/rentals`) |
| **Cold-Chain & Pharmacy Compliance** | Cold Storage Telemetry (`/admin/cold-storage`), Gel-Pack & PCM Conditioning Prep (`/admin/cooling-prep`), Rx Vault (`/admin/rx-vault`), Controlled Drug Register (`/admin/controlled-log`), Batch Recalls & Quarantine (`/admin/recalls`), Pharmacovigilance ADR Desk (`/admin/adr`), Pharmacist Tele-Consult Queue (`/admin/consults`), Bio-Medical Disposal (`/admin/disposal`), Calibration Registry (`/admin/calibrations`), Key Custody (`/admin/key-custody`), Quality GDP CAPA Desk (`/admin/capa`), Hub Power & Generator Monitor (`/admin/power-log`) |
| **Delivery Partner PWA** | Responsive Collapsible Sidebar + 5-Tab Bottom App Bar (`/delivery`), Optimized Multi-Stop Route Runsheet (`/delivery/route`), My Active Orders & OTP/Geo-POD (`/delivery/orders`), Carrier Box Temp Logger, Assigned Gear & Lab Pickups (`/delivery/gear`), COD Cash Deposit & Field Advance Float (`/delivery/earnings`), SOP Handbook (`/delivery/sop`), Offline Sync Queue |
| **Finance, CRM & Governance** | Settlements, Cash Vault & Petty Float (`/admin/settlements`), Monthly Consolidated GST Tax Statements (`/admin/statements`), B2B Clinic Credit Accounts (`/admin/b2b`), Customer Loyalty Wallet & Adherence (`/admin/customers`, `/admin/adherence`), Feedback NPS (`/admin/feedback`), Staff Licenses & Training Credentials (`/admin/credentials`), SLA Executive Reports (`/admin/reports`), Settings & Outbound Webhooks (`/admin/settings`) |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React `19.2`, Vite `8.0`, Tailwind CSS `v4.2`, Redux Toolkit `2.11`, React Router `v7`, Workbox PWA (`vite-plugin-pwa`), `lucide-react`, `react-icons`, `recharts`, `sweetalert2`, `jsqr`, `qrcode` |
| **Backend** | Node.js, Express `5.2`, Mongoose `9.4`, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Razorpay SDK `2.9`, `cors`, `dotenv` |
| **Security & Reliability** | Helmet-style security headers, API & auth rate limiters, audit action logs, RBAC (`admin` / `delivery`), HMAC-SHA256 payment & webhook signatures, DB-aware health probes & graceful shutdown |

---

## Project Structure

```text
deliveryhub-master/
├── package.json                  # Monorepo root scripts (install:all, build, lint, start, seed)
├── README.md                     # Architecture documentation & setup guide
├── .gitignore                    # Root ignore rules (.env, node_modules, dist)
├── client-new/                   # React 19 + Vite PWA Frontend
│   ├── .env.example              # Frontend env template
│   ├── index.html                # App metadata & deferred PWA install hook
│   ├── vite.config.js            # Vite + Workbox injectManifest PWA config
│   └── src/
│       ├── components/           # Shells, Sidebars, MobileBottomNav, Modals, UI Primitives
│       ├── context/              # PwaContext, AdminSidebarContext, DeliverySidebarContext
│       ├── pages/                # LandingPage + 47 Admin, Delivery & Public pages
│       ├── redux/                # Auth state management (authSlice)
│       ├── services/             # Axios API client (interceptors & timeout handling)
│       └── utils/                # Route optimizer, offlineQueue, CSV/WhatsApp, imageCompress
└── server/                       # Express 5 + Mongoose 9 API & Static PWA Server
    ├── .env.example              # Backend env template
    ├── server.js                 # Express entrypoint, SSE, health check, static dist serving
    ├── seed.js                   # Seed initial Admin, Delivery Partner & medicine catalog
    ├── seedOrders.js             # Seed sample operational orders & zones
    ├── config/                   # MongoDB connection setup
    ├── controllers/              # Route business logic controllers
    ├── middlewares/              # JWT auth/RBAC & rate limiting / audit trail
    ├── models/                   # 45+ Mongoose schemas
    ├── routes/                   # Modular Express routers
    └── utils/                    # SSE eventBus & HMAC webhook dispatcher
```

---

## Environment Variables

Copy the example templates before starting locally or deploying:

- **Backend (`server/.env`)** — see [`server/.env.example`](server/.env.example):
  - `PORT` — HTTP port (default `5000`)
  - `MONGO_URI` — MongoDB connection URI (**required**)
  - `JWT_SECRET` — Secret used to sign JWT auth tokens (**required**)
  - `RAZORPAY_KEY_ID` / `RAZORPAY_SECRET` — Razorpay payment keys
  - `CORS_ORIGIN` — Comma-separated allowed origins (optional when served via backend)
  - `SERVE_CLIENT` — Set to `false` to disable Express static serving of `client-new/dist`

- **Frontend (`client-new/.env`)** — see [`client-new/.env.example`](client-new/.env.example):
  - `VITE_RAZORPAY_KEY_ID` — Public Razorpay key for checkout dialogs

---

## Quick Start & Local Development

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Files
```bash
cp server/.env.example server/.env
cp client-new/.env.example client-new/.env
```
Fill in valid `MONGO_URI`, `JWT_SECRET`, and payment gateway credentials in `server/.env`.

### 3. Seed Initial Demo Data (Optional)
```bash
npm run seed
npm run seed:orders
```

### 4. Run in Development Mode
Run API server and Vite dev server in two terminals:
```bash
npm run dev:server
npm run dev:client
```

### 5. Lint Code
```bash
npm run lint
```

---

## Production Build & Deployment

Build the production PWA bundle (`client-new/dist`) and start the unified Node/Express server (`server/server.js` automatically serves `client-new/dist` and handles SPA routing alongside `/api/*`):

```bash
npm run build
npm start
```

### Health Readiness Probe
Verify API + MongoDB connectivity at runtime:
```http
GET /api/health
```
Returns HTTP `200` when MongoDB is connected (`"dbState": "connected"`) or HTTP `503` if the database connection is degraded.

---

## Deploying to Render

This repository includes a [`render.yaml`](render.yaml) blueprint and supports **two** Render hosting options:

### Option A — Unified Full-Stack Web Service (Recommended)
Host both backend API and React PWA frontend on one Render URL:
1. Go to [Render Dashboard](https://dashboard.render.com) → **New +** → **Web Service** → connect `Suraj-9891/DevCenter` (`main` branch) — or choose **New +** → **Blueprint** to auto-import `render.yaml`.
2. Verify settings:
   - **Root Directory**: `.` (leave blank)
   - **Build Command**: `npm run build` *(automatically installs `server` + `client-new` including `--include=dev` for `vite`, even when `NODE_ENV=production`, then builds the PWA bundle)*
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Under **Environment**, add variables from [`server/.env.render.example`](server/.env.render.example):
   - `NODE_ENV` = `production`
   - `MONGO_URI` = your MongoDB Atlas URI
   - `JWT_SECRET` = strong random secret
   - `RAZORPAY_KEY_ID` & `RAZORPAY_SECRET` = your Razorpay credentials
   - `SERVE_CLIENT` = `true`

### Option B — Backend-Only on Render (Separate Vercel / Netlify Frontend)
If hosting **only `server/`** on Render:
1. Create a Web Service connected to `Suraj-9891/DevCenter` (`main` branch).
2. Set:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Add **Environment** variables in Render:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = your MongoDB Atlas URI
   - `JWT_SECRET` = strong random secret
   - `RAZORPAY_KEY_ID` & `RAZORPAY_SECRET` = your Razorpay keys
   - `SERVE_CLIENT` = `false`
   - `CORS_ORIGIN` = `https://your-frontend-domain.vercel.app` (your exact frontend origin)
4. On your separate frontend host (`client-new`), set `VITE_API_URL=https://your-render-backend.onrender.com/api` and rebuild.

### Important MongoDB Atlas & Initial Seed Checklist
- In **MongoDB Atlas → Network Access**, add IP `0.0.0.0/0` so Render's dynamic outbound servers can connect to MongoDB.
- After the first live deploy, open **Render → Shell** (or run locally pointing to your Atlas `MONGO_URI`) and run `npm run seed` to create initial Admin, Rider, and catalog data if needed.
