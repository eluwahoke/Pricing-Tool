#!/usr/bin/env python3
"""
Flask application entry point - Production Ready
Supports both development (Flask dev server) and production (Waitress)
"""
import os
import sys
from pathlib import Path

# Ensure project directory is in path
project_dir = Path(__file__).parent
if str(project_dir) not in sys.path:
    sys.path.insert(0, str(project_dir))

# Import create_app
try:
    from __init__ import create_app
    print("✅ Using create_app from __init__.py")
except ImportError:
    try:
        from app import create_app
        print("✅ Using create_app from app.py")
    except ImportError as e:
        print(f"❌ Error importing create_app: {e}")
        print("\nMake sure you have installed Flask:")
        print("  pip install flask")
        sys.exit(1)

# Create the Flask application
app = create_app()

def print_startup_info():
    """Print startup information"""
    print("\n" + "="*70)
    print("🚀 PVT Pricing Tool Backend")
    print("="*70)
    print(f"📍 Environment: {os.getenv('FLASK_ENV', 'production')}")
    print(f"🐍 Python: {sys.version.split()[0]}")
    print(f"🗄️  Database: {app.config.get('SQLALCHEMY_DATABASE_URI', 'Not configured')[:60]}...")
    print(f"🌐 CORS Origins: {', '.join(app.config.get('CORS_ORIGINS', []))}")
    print("="*70)
    
    # Print routes
    print("\n📋 API Endpoints:")
    routes = []
    for rule in app.url_map.iter_rules():
        if rule.endpoint != 'static':
            methods = sorted(rule.methods - {'HEAD', 'OPTIONS'})
            routes.append({
                'path': str(rule),
                'methods': ', '.join(methods),
            })
    
    routes.sort(key=lambda x: x['path'])
    
    for route in routes[:20]:  # Show first 20 routes
        methods = route['methods'].ljust(25)
        print(f"   {methods} {route['path']}")
    
    if len(routes) > 20:
        print(f"   ... and {len(routes) - 20} more routes")
    
    print("="*70)

def run_development():
    """Run with Flask development server"""
    print("\n⚠️  DEVELOPMENT MODE - Not for production!")
    print("="*70)
    print("🎯 Server: http://localhost:8080")
    print("💡 Health: http://localhost:8080/health")
    print("📋 Routes: http://localhost:8080/api/routes")
    print("="*70 + "\n")
    
    app.run(
        host='0.0.0.0',
        port=8080,
        debug=True,
        use_reloader=True
    )

def run_production():
    """Run with Waitress production server"""
    try:
        from waitress import serve
        
        print("\n✅ PRODUCTION MODE - Using Waitress WSGI Server")
        print("="*70)
        print("🎯 Server: http://localhost:8080")
        print("💡 Health: http://localhost:8080/health")
        print("🔧 Threads: 4")
        print("📝 Logging: Console output")
        print("="*70)
        print("\n🟢 Server is running... (Press Ctrl+C to stop)\n")
        
        # Run with Waitress
        serve(
            app,
            host='0.0.0.0',
            port=8080,
            threads=4,  # Adjust based on your needs
            url_scheme='http',
            channel_timeout=60,
            _quiet=False  # Show request logs
        )
        
    except ImportError:
        print("\n⚠️  Waitress not installed!")
        print("="*70)
        print("Install it with: pip install waitress")
        print("Falling back to Flask development server...")
        print("="*70 + "\n")
        run_development()

if __name__ == "__main__":
    print_startup_info()
    
    # Determine which server to use
    env = os.getenv('FLASK_ENV', 'production').lower()
    use_production = '--production' in sys.argv or env == 'production'
    use_development = '--development' in sys.argv or env == 'development'
    
    # Check if waitress is available
    try:
        import waitress
        has_waitress = True
    except ImportError:
        has_waitress = False
    
    # Decision logic
    if use_development:
        run_development()
    elif use_production and has_waitress:
        run_production()
    elif use_production and not has_waitress:
        print("\n⚠️  Production mode requested but Waitress not installed")
        print("Install: pip install waitress")
        print("Falling back to development server...\n")
        run_development()
    else:
        # Default: production if available, otherwise development
        if has_waitress:
            run_production()
        else:
            run_development()
