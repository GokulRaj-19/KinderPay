# KinderPay — Kindergarten Fee Management Portal

A production-ready React frontend for a **Kindergarten Fee Management, Defaulter Tracking & Multi-Channel Parent Reminder System** covering Pre-KG, LKG, and UKG.

## 🚀 Tech Stack

| Layer | Tech |
|---|---|
| Framework | React 18 + Vite 5 |
| Styling | Tailwind CSS 3 |
| Routing | React Router v6 |
| HTTP Client | Axios |
| Icons | Lucide React |
| Toasts | react-hot-toast |
| Date utils | date-fns |
| Font | Plus Jakarta Sans |

## 📂 Project Structure

```
src/
├── app/           → App entry, router, providers, layout
├── features/      → Feature-sliced modules
│   ├── dashboard/ → KPI grid, class breakdown, reminder pipeline
│   ├── defaulters/→ Table, filters, bulk actions, ledger drawer
│   ├── students/  → Registry, form modal, sibling groups
│   ├── automation/→ Schedule rules, template editor, delivery logs
│   └── checkout/  → Parent payment flow with receipt
├── shared/        → Reusable UI components, hooks, utils
└── services/      → API layer + mock data
```

## ⚡ Getting Started

```bash
cd kindergarten-fee-portal
pnpm install      # or npm install
cp .env.example .env
pnpm dev          # starts on http://localhost:3000
```

## 🔗 Connecting to Flask Backend

1. Set `VITE_API_BASE_URL=http://localhost:5000/api` in `.env`
2. Set `VITE_USE_MOCK=false` to switch from mock data to live API
3. The Vite proxy (`/api` → `:5000`) handles CORS during development

## 📄 Flask API Contract

| Endpoint | Method | Description |
|---|---|---|
| `/api/dashboard/summary` | GET | KPI metrics, class breakdown, reminder pipeline |
| `/api/defaulters` | GET | Paginated defaulter list (query: class, status, search) |
| `/api/students/:id/ledger` | GET | Full fee ledger for a student |
| `/api/reminders/send` | POST | Send single reminder |
| `/api/reminders/bulk-send` | POST | Bulk reminder dispatch |
| `/api/payments/offline` | POST | Record cash/offline payment |
| `/api/students` | GET/POST | List / create students |
| `/api/students/:id` | PUT/DELETE | Update / remove student |
| `/api/automation/rules` | GET | List schedule rules |
| `/api/automation/rules/:id` | PATCH | Toggle rule status |
| `/api/automation/templates` | GET | List message templates |
| `/api/automation/templates/:id` | PUT | Update template |
| `/api/automation/logs` | GET | Delivery log history |
| `/api/checkout/invoice/:sid/:iid` | GET | Parent payment invoice |
| `/api/checkout/initiate` | POST | Initiate Razorpay order |
| `/api/checkout/verify` | POST | Verify payment & generate receipt |

## 🎨 Design Tokens

| Token | Value |
|---|---|
| Brand Accent | `#E04F4E` |
| Brand Hover | `#C83E3D` |
| Brand Light | `#FFF5F5` |
| Brand Soft | `#FEE2E2` |
| Canvas BG | `#F9FAFB` |
| Card BG | `#FFFFFF` |
| Border | `#E5E7EB` |
| Heading | `#1E293B` |
| Body | `#475569` |

## 📱 Pages

- **`/dashboard`** — Overview KPIs, class collection, reminder pipeline, priority defaulters
- **`/defaulters`** — Sortable/filterable table, bulk reminders, offline payment recording, ledger drawer
- **`/students`** — Full student registry with add/edit/delete, sibling group tracking
- **`/automation`** — Reminder schedule rules, WhatsApp/SMS/Email template editor with live mobile preview, delivery logs
- **`/checkout/:studentId`** — Parent-facing secure fee payment page with receipt
