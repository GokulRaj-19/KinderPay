from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from .extensions import db, migrate, jwt
from .routes.auth import auth_bp
from .routes.students import students_bp
from .routes.defaulters import defaulters_bp
from .routes.automation import automation_bp
from .routes.settings import settings_bp
from .routes.dashboard import dashboard_bp
from .routes.payments import payments_bp
from .utils.errors import register_error_handlers
from .services.scheduler_service import init_scheduler


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    register_error_handlers(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(students_bp)
    app.register_blueprint(defaulters_bp)
    app.register_blueprint(automation_bp)
    app.register_blueprint(settings_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(payments_bp)

    @app.get("/api/health")
    def health():
        uri = app.config.get("SQLALCHEMY_DATABASE_URI", "")
        db_type = "postgresql" if uri.startswith("postgresql") else "sqlite"
        return jsonify({"status": "ok", "database": db_type})

    init_scheduler(app)
    return app
