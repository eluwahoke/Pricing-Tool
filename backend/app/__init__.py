# app/__init__.py
"""
Application factory for PVT Tool Backend
"""
from flask import Flask, jsonify
from flask_migrate import Migrate
from flask_cors import CORS

migrate = Migrate()

def create_app():
    """Create and configure Flask application"""
    app = Flask(__name__)
    
    # Load configuration
    from .config import Config
    app.config.from_object(Config)
    
    # Initialize extensions
    from .extensions import db, bcrypt
    db.init_app(app)
    bcrypt.init_app(app)
    migrate.init_app(app, db)
    
    # ===================================================================
    # CORS Configuration - Allow frontend to access backend
    # ===================================================================
    CORS(app, 
         resources={r"/api/*": {
             "origins": [
                 "http://localhost",
                 "http://localhost:80", 
                 "http://localhost:5173",
                 "http://127.0.0.1",
                 "http://127.0.0.1:80",
                 "http://127.0.0.1:5173"
             ],
             "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
             "allow_headers": ["Content-Type", "Authorization"],
             "supports_credentials": True
         }})
    
    # ===================================================================
    # Import models to ensure they're registered with SQLAlchemy
    # ===================================================================
    with app.app_context():
        from .models.users import User
        from .models.quote import Quote
        
        # Optional: Import config models if using database
        try:
            from .models.config import SelectOption, BaseRate, CountryRate, FirstLossRate
        except ImportError:
            pass  # Config models may not exist if using CSV only
    
    # ===================================================================
    # Register Blueprints
    # ===================================================================
    from .routes.user_routes import user_bp
    from .routes.quote_routes import quote_bp
    from .routes.csv_routes import csv_bp
    
    app.register_blueprint(user_bp)
    app.register_blueprint(quote_bp)
    app.register_blueprint(csv_bp)
    
    # ===================================================================
    # Health Check Endpoint
    # ===================================================================
    @app.route("/health")
    @app.route("/api/health")
    def health():
        """Health check endpoint"""
        return jsonify({
            "status": "ok",
            "service": "PVT Backend",
            "version": "1.0.0"
        }), 200
    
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