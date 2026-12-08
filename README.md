# SabawyanShop

**Ethiopian Cultural Marketplace for Buying, Renting, and Custom-Ordering Heritage Clothing & Crafts**

SabawyanShop connects verified Ethiopian weavers, tailors, jewelers, and instrument makers with buyers and renters in Ethiopia and across the diaspora. Listings support **buying**, **date-based renting** (with availability calendars, deposits, and handover/return inspections), and **made-to-order custom commissions** coordinated by sellers alongside their private designers and tailors.

---

## Core Capabilities

- **Multi-Mode Cultural Catalog (`/shop`, `/listings/:id`, `/collections/:slug`)**
  - Filter by listing mode (`Buy` / `Rent`), category, culture, region, occasion, size, and ETB price range with collapsible filter sections and live bilingual search (English & Amharic).
  - Multi-variant listings (size, color, SKU, stock, variant pricing, and garment measurements).
  - Approximate diaspora currency display (`ETB` alongside `USD`, `EUR`, `GBP`) and Ethiopian calendar support.
- **Buying & Non-Custodial Settlement (`/cart`, `/checkout`, `/account/orders`)**
  - Multi-seller cart splitting orders automatically per verified seller.
  - Non-custodial payment recording: buyers settle externally via seller-accepted methods (Telebirr, bank transfer, cash, diaspora remittance), upload payment proof (**"I have paid"**), and sellers confirm receipt.
- **Rentals & Deposit Lifecycle (`/listings/:id/rent`, `/account/rentals`, `/seller/rentals`)**
  - Interactive availability calendar with buffer-day enforcement and double-booking prevention.
  - Handover and return condition tracking, inspection workflows, late-fee / deposit adjustments, extensions, and rent-to-buy conversions.
- **Custom Made-to-Order Commissions (`/custom/new`, `/account/custom`, `/seller/custom`)**
  - 3-step custom brief wizard (garment details, reference photos, saved body measurements or in-person tailoring).
  - Revision rounds, itemized quotes, deposit tracking, production progress updates, and private seller collaborator contacts (`/seller/contacts`).
- **Real-Time Messaging & Notifications (`/messages`, `/notifications`)**
  - Order, rental, custom-order, and support chat powered by Socket.IO with contact masking before a confirmed transaction.
- **Trust, Governance & Admin Console (`/admin/*`)**
  - Seller verification (encrypted Fayda / National ID handling), listing moderation, dispute resolution workflows (`/account/disputes`, `/admin/disputes`), seller fee ledger settlement, bilingual CMS content/collections, platform reports with CSV export, immutable audit logs, and Super-Admin vs. Staff-Admin permissions.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, React Router v7, Redux Toolkit, Vite 8, Tailwind CSS v4, Formik + Yup, Axios, Socket.IO Client, react-hot-toast, oxlint |
| **Backend** | Node.js (ES Modules), Express 4, MongoDB + Mongoose 7, Socket.IO, Joi, express-validator, JSON Web Tokens, bcryptjs, Cloudinary, Nodemailer, Winston |
| **Testing** | Node.js built-in test runner (`node --test`) |

---

## Project Structure

```text
SabawyanShop/
├── backend/
│   ├── server.js                     # API entrypoint & Socket.IO server
│   ├── tests/                        # Unit & API integration tests
│   └── src/
│       ├── app.js                    # Express app, CORS, security & routes
│       ├── config/                   # MongoDB & Cloudinary config
│       ├── controllers/              # Route handlers (auth, products, orders, rentals, custom, admin...)
│       ├── middleware/               # Auth, RBAC, Joi & express-validator rules
│       ├── models/                   # Mongoose schemas
│       ├── routes/                   # REST v1 route definitions
│       ├── services/                 # Business logic, cultural taxonomy & demo seeders
│       ├── sockets/                  # Real-time chat handlers
│       └── utils/                    # Validators, currency, Ethiopic calendar, audit & encryption
└── frontend/
    ├── index.html
    ├── vercel.json                   # SPA rewrite rule for Vercel client-side routes
    ├── public/demo/                  # Static product imagery for demo catalog items
    └── src/
        ├── app/
        │   ├── layouts/              # PublicLayout, AuthLayout, AccountLayout, SellerLayout, AdminLayout
        │   └── router/               # Lazy routes & Auth/Role/Guest guards
        ├── features/                 # Feature modules (auth, catalog, cart, orders, rentals, custom-orders, chat, disputes, reviews, account, seller, admin, notifications)
        ├── shared/
        │   ├── api/                  # Axios client with refresh-token & normalized error parsing
        │   ├── components/           # Design-token UI library (Button, Input, Table, Calendar, BackButton, CollapsibleSection...)
        │   ├── hooks/                # i18n & debounce hooks
        │   ├── utils/                # Error normalization & formatters
        │   └── validation/           # Centralized Yup validation schemas
        └── styles/                   # Tailwind v4 theme & Natural Indigo / Raw Cotton tokens
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20` and **npm**
- **MongoDB** connection string (local or MongoDB Atlas)

### 1. Clone & Install Dependencies

```bash
git clone <repository-url>
cd SabawyanShop

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment Variables

Copy the example environment files and replace placeholders with your credentials:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

**`backend/.env`**

```env
PORT=5001
NODE_ENV=development
API_URL=http://localhost:5001
CLIENT_URL=http://localhost:3000

MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/sabawyan
JWT_SECRET=replace-with-strong-secret
JWT_REFRESH_SECRET=replace-with-strong-refresh-secret
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# Optional services
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=
EMAIL_PASS=
```

**`frontend/.env`**

```env
VITE_API_URL=http://localhost:5001/api/v1
VITE_WS_URL=http://localhost:5001
```

### 3. Seed Cultural Taxonomy & Demo Catalog

Populate categories, cultures, regions, occasions, platform settings, curated collections, 9 multi-variant demo cultural products, and demo accounts:

```bash
cd backend
npm run seed
```

### 4. Start Development Servers

Run the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend API (port 5001)
cd backend
npm run dev

# Terminal 2 — Frontend Vite Dev Server (port 3000, proxies /api & /socket.io)
cd frontend
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Seeded Demo Accounts

Running `npm run seed` creates the following demo users for local testing:

| Role | Email | Phone | Password | Notes |
| --- | --- | --- | --- | --- |
| **Super Admin** | `admin@sabawyan.et` | `+251900000001` | `AdminPassword123!` | Full `/admin` & `/admin/staff` access (`2FA` disabled by default for local dev) |
| **Buyer** | `buyer@demo.sabawyan.et` | `+251911000002` | `DemoPassword123!` | Verified customer account |
| **Seller 1** | `shiromeda@demo.sabawyan.et` | `+251911223344` | `DemoPassword123!` | Shiro Meda Heritage Looms |
| **Seller 2** | `royalbridal@demo.sabawyan.et` | `+251922334455` | `DemoPassword123!` | Addis Royal Ceremonial & Bridal |
| **Seller 3** | `lalibelaguild@demo.sabawyan.et` | `+251933445566` | `DemoPassword123!` | Lalibela Silver & Artisan Guild |

---

## Verification & Quality Checks

### Backend Tests

```bash
cd backend
npm test
```

### Frontend Lint & Production Build

```bash
cd frontend
npm run lint
npm run build
```

---

## Deployment

### Frontend (Vercel)

1. Import the repository into Vercel and set **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. Set Environment Variables in Vercel:
   - `VITE_API_URL=https://<your-backend-domain>/api/v1`
   - `VITE_WS_URL=https://<your-backend-domain>`
4. [`frontend/vercel.json`](frontend/vercel.json) handles SPA rewrites (`/(.*)` -> `/index.html`) so direct navigation and refreshes on `/login`, `/shop`, `/seller`, or `/admin` never 404.

### Backend (Render / Node Host)

1. Set **Root Directory** to `backend`, build command `npm install`, start command `npm start`.
2. Configure `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `CLIENT_URL=https://<your-vercel-app>.vercel.app`.
