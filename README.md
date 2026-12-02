# Notifi-Reminder-System — Enterprise Fee Management Platform

A full-stack kindergarten & school fee management portal featuring a dynamic executive dashboard, class & student roster management, defaulter tracking, payment ledger with installment views, automated multi-channel reminders (WhatsApp, SMS, Email), and PDF report generation.

---

## Features

- **Dynamic Executive Dashboard:** Live cross-filtered KPI cards, 3M/6M/12M Monthly Collection Trend chart, interactive Fee Status donut chart, due-date calendar with multi-due badges and date-filtered drill-down, static Class-wise Fee Collection summary, and Defaulters table.
- **Real-Time Cross-Tab Sync:** Any create, update, payment, or reminder action automatically refreshes the Dashboard in-tab and across open browser tabs (`CustomEvent` + `BroadcastChannel`).
- **Class & Student Management:** Class/batch cards, academic year filtering, student CRUD with form validation, and PDF registry export.
- **Defaulters & Bulk Reminders:**
  - Dedicated **WhatsApp** (automatically split into **batches of 5** to respect WhatsApp's recipient limit) and **SMS & Email** channels.
  - Date-specific drill-down from the Dashboard calendar (`/defaulters?dueDate=YYYY-MM-DD`).
- **Payment Records:** `All Transactions` and `By Student (Installments)` views, mode-aware validation (Reference/UTR hidden/optional for Cash, shown for UPI/Bank/Card/Cheque), and PDF export.
- **Reminder Automation:**
  - 4 configurable schedule stages triggered daily at **09:00 AM** (`APScheduler` cron).
  - Anti-spam pacing for **Email & SMS** at **1 message per minute** with `Queued` → `Delivered`/`Sent` status tracking.
  - Editable multi-channel message templates with live mobile preview.

---

## Tech Stack

- **Frontend:** React 18, Vite 5, Tailwind CSS 3, React Router 6, Axios, Lucide Icons, jsPDF + jsPDF-AutoTable
- **Backend:** Python 3.12, Flask, Flask-SQLAlchemy, Flask-Migrate, Flask-JWT-Extended, APScheduler, PostgreSQL (with automatic local SQLite fallback)
- **Testing:** Pytest (backend), Playwright & ESLint (frontend)

---

## Project Structure

```text
Pay_Fees/
├── .gitignore
├── README.md
├── kindergarten-fee-backend/
│   ├── app/
│   │   ├── __init__.py              # Flask app factory, blueprints & scheduler startup
│   │   ├── extensions.py            # SQLAlchemy, Migrate, JWT
│   │   ├── models.py                # Student, FeeItem, Payment, AutomationRule, MessageTemplate, DeliveryLog
│   │   ├── seed.py                  # Default admin, settings, 4 rules & message templates
│   │   ├── routes/                  # auth, dashboard, students, defaulters, payments, automation, settings
│   │   ├── services/
│   │   │   ├── reminder_service.py  # WhatsApp, SMS & Email dispatch with 1/min queue pacer
│   │   │   └── scheduler_service.py # Daily 09:00 AM cron job for active rules
│   │   └── utils/                   # Validators & error handlers
│   ├── tests/                       # Pytest suite
│   ├── config.py
│   ├── requirements.txt
│   ├── run.py
│   └── seed_sample_data.py          # Resets and seeds sample students, payments & delivery logs
│
└── kindergarten-fee-portal/
    ├── src/
    │   ├── app/                     # App shell, router, providers, Sidebar & TopHeader
    │   ├── features/                # dashboard, students, defaulters, payments, automation, checkout, settings, auth
    │   ├── services/                # Axios httpClient (with live sync) & API wrappers
    │   └── shared/                  # Modal, SlideDrawer, DataTable, hooks & PDF/sync utilities
    ├── tests/                       # Playwright E2E specs
    └── package.json
```

---

## Prerequisites

- **Node.js** `>= 18` and **npm**
- **Python** `>= 3.11`
- **Git** (configured with your GitHub username & email)
- *(Optional)* **PostgreSQL** — if PostgreSQL is unavailable locally, `run.py` automatically falls back to SQLite (`instance/kinderpay_local.db`).

---

## Local Setup

### 1. Backend Setup

```bash
cd kindergarten-fee-backend
python -m venv venv

# Windows PowerShell
.\venv\Scripts\Activate.ps1
# macOS / Linux
# source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` with your local secrets and optional SMTP/SMS/WhatsApp credentials (when left blank, reminders run safely in dry-run mode).

*(Optional)* Seed sample test data (16 students across 4 classes, 23 payments, 8 delivery logs):

```bash
python seed_sample_data.py
```

Start the Flask API server (`http://127.0.0.1:5000`):

```bash
python run.py
```

### 2. Frontend Setup

```bash
cd kindergarten-fee-portal
npm install
npm run dev -- --port 3000
```

Open **`http://localhost:3000`** in your browser.

---

## Verification & Checks

### Frontend Lint & Production Build

```bash
cd kindergarten-fee-portal
npm run lint
npm run build
```

### Backend Syntax & Tests

```bash
cd kindergarten-fee-backend
.\venv\Scripts\python.exe -m py_compile config.py run.py seed_sample_data.py app/routes/dashboard.py app/services/reminder_service.py app/services/scheduler_service.py
.\venv\Scripts\python.exe -m pytest tests -v
```
