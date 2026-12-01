import os
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError
from app import create_app
from app.extensions import db
from app.seed import seed_database
from config import Config


class LocalFallbackConfig(Config):
    SQLALCHEMY_DATABASE_URI = "sqlite:///kinderpay_local.db"


def _can_connect(uri: str) -> bool:
    if not uri.startswith("postgresql"):
        return True
    try:
        engine = create_engine(uri, connect_args={"connect_timeout": 3})
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        engine.dispose()
        return True
    except OperationalError as exc:
        print(f"[WARN] PostgreSQL unavailable ({exc}). Falling back to local SQLite (kinderpay_local.db).")
        return False


selected_config = Config if _can_connect(Config.SQLALCHEMY_DATABASE_URI) else LocalFallbackConfig
app = create_app(selected_config)


@app.cli.command("init-db")
def init_db_command():
    """Create database tables and seed sample data."""
    with app.app_context():
        db.create_all()
        seed_database()
        print("Database tables created and seeded.")


if __name__ == "__main__":
    with app.app_context():
        db.create_all()
        seed_database()
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True, use_reloader=False)
