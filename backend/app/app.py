# app/app.py - Updated with CSV routes
from flask import Flask, jsonify
from flask_migrate import Migrate
from .config import Config
from .extensions import db, bcrypt, cors
from .routes.user_routes import user_bp
from .routes.quote_routes import quote_bp
from .routes.csv_routes import csv_bp  # NEW - CSV-based routes

migrate = Migrate()

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Init extensions
    db.init_app(app)
    bcrypt.init_app(app)
    migrate.init_app(app, db)


    # ✅ UPDATED CORS - Allow Vercel deployment
    cors.init_app(
        app,
        resources={
            r"/api/*": {
                "origins": [
                    "http://localhost:5173",  # Local development
                    "https://*.vercel.app",   # Vercel preview deployments
                    "https://react-pricing-tool.vercel.app/"  # Your production domain
                ],
                "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization"],
                "supports_credentials": True
            }
        }
    )


    # Force model registration for quotes and users (still using DB)
    from .models.users import User
    from .models.quote import Quote

    # Register Blueprints
    app.register_blueprint(user_bp)
    app.register_blueprint(quote_bp)
    app.register_blueprint(csv_bp)  # NEW - CSV routes

    # Health check
    @app.route("/health")
    def health():
        return {"status": "ok"}

    # Error handlers
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"success": False, "message": "Not found"}), 404

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"success": False, "message": "Server error"}), 500


    # ✅ Handle OPTIONS requests for CORS preflight
    @app.after_request
    def after_request(response):
        response.headers.add('Access-Control-Allow-Origin', '*')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
        return response

   
    return app