# KinderPay — Flask + PostgreSQL Backend

Production-ready Python Flask REST API backed by PostgreSQL (`SQLAlchemy` + `Flask-Migrate`), JWT auth, APScheduler, and `pytest`.

## 1. Create PostgreSQL Database
```sql
CREATE DATABASE kinderpay_db;
```

## 2. Install & Run (Windows PowerShell)
```powershell
cd kindergarten-fee-backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env

# Initialize database migrations (optional, or run.py auto-creates & seeds)
flask --app run.py db init
flask --app run.py db migrate -m "Initial schema"
flask --app run.py db upgrade
flask --app run.py init-db

# Start API server on http://localhost:5000
python run.py
```

## 3. Run Backend Tests
```powershell
pytest -v
```

## 4. Connect React Frontend
In `kindergarten-fee-portal/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_USE_MOCK=false
```
