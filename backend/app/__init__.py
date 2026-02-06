"""Application factory for PVT Tool Backend"""
from flask import Flask, jsonify, request
from flask_migrate import Migrate
from flask_cors import CORS
import os

migrate = Migrate()

def create_app():
    """Create and configure Flask application"""
    app = Flask(__name__)
    
    # Configuration
    from .config import Config
    app.config.from_object(Config)
    
    # Extensions
    from .extensions import db, bcrypt
    db.init_app(app)
    bcrypt.init_app(app)
    migrate.init_app(app, db)
    
    # CORS
    CORS(app, resources={
        r"/api/*": {
            "origins": ["https://*.vercel.app", "http://localhost:*"],
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"],
            "supports_credentials": False,
            "max_age": 3600
        }
    })
    
    @app.after_request
    def after_request(response):
        origin = request.headers.get('Origin')
        if origin:
            response.headers['Access-Control-Allow-Origin'] = origin
            response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
            response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
        return response
    
    # Models
    with app.app_context():
        from .models.users import User
        from .models.quote import Quote
    
    # Blueprints
    from .routes.user_routes import user_bp
    from .routes.quote_routes import quote_bp
    from .routes.csv_routes import csv_bp
    
    app.register_blueprint(user_bp)
    app.register_blueprint(quote_bp)
    app.register_blueprint(csv_bp)
    
    # Health check
    @app.route("/health")
    def health():
        return jsonify({"status": "ok", "service": "PVT Backend"}), 200
    # ===================================================================
    # Error Handlers
    # ===================================================================
    @app.errorhandler(404)
    def not_found(e):
        """Handle 404 errors"""
        return jsonify({
            "success": False,
            "error": "Not found",
            "message": str(e)
        }), 404
    
    @app.errorhandler(500)
    def server_error(e):
        """Handle 500 errors"""
        return jsonify({
            "success": False,
            "error": "Server error",
            "message": str(e)
        }), 500
    
    @app.errorhandler(Exception)
    def handle_exception(e):
        """Handle all other exceptions"""
        app.logger.error(f"Unhandled exception: {str(e)}")
        return jsonify({
            "success": False,
            "error": "Internal server error",
            "message": str(e)
        }), 500
    
    # ===================================================================
    # Debug: List all registered routes
    # ===================================================================
    @app.route("/api/routes")
    def list_routes():
        """List all registered routes (debug only)"""
        routes = []
        for rule in app.url_map.iter_rules():
            routes.append({
                "endpoint": rule.endpoint,
                "methods": list(rule.methods),
                "path": str(rule)
            })
        return jsonify(routes), 200
    
    return app