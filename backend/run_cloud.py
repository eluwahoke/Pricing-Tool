#!/usr/bin/env python3
"""
Flask application entry point - Cloud Deployment Ready
Supports Railway, Render, Heroku, and local development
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
    env = os.getenv('FLASK_ENV', 'production')
    port = app.config.get('PORT', 8080)
    
    print("\n" + "="*70)
    print("🚀 PVT Pricing Tool Backend")
    print("="*70)
    print(f"📍 Environment: {env}")
    print(f"🐍 Python: {sys.version.split()[0]}")
    print(f"🌐 Port: {port}")
    print(f"🗄️  Database: {app.config.get('SQLALCHEMY_DATABASE_URI', 'Not configured')[:60]}...")
    
    cors_origins = app.config.get('CORS_ORIGINS', [])
    if cors_origins:
        print(f"🔓 CORS Origins: {len(cors_origins)} configured")
        for origin in cors_origins[:3]:
            print(f"   - {origin}")
        if len(cors_origins) > 3:
            print(f"   ... and {len(cors_origins) - 3} more")
    
    print("="*70)
    
    # Print key routes
    print("\n📋 Key API Endpoints:")
    key_routes = ['/health', '/api/users', '/api/login', '/api/quotes', '/api/calculate-premium']
    routes = []
    for rule in app.url_map.iter_rules():
        if str(rule) in key_routes:
            methods = sorted(rule.methods - {'HEAD', 'OPTIONS'})
            routes.append({
                'path': str(rule),
                'methods': ', '.join(methods),
            })
    
    routes.sort(key=lambda x: x['path'])
    for route in routes:
        methods = route['methods'].ljust(20)
        print(f"   {methods} {route['path']}")
    
    print("="*70)

def run_with_waitress():
    """Run with Waitress production server"""
    try:
        from waitress import serve
        
        port = app.config.get('PORT', 8080)
        
        print("\n✅ PRODUCTION MODE - Using Waitress WSGI Server")
        print("="*70)
        print(f"🎯 Server: http://0.0.0.0:{port}")
        print(f"💡 Health: http://0.0.0.0:{port}/health")
        print("🔧 Threads: 4")
        print("="*70)
        print("\n🟢 Server is running... (Press Ctrl+C to stop)\n")
        
        # Run with Waitress
        serve(
            app,
            host='0.0.0.0',
            port=port,
            threads=4,
            url_scheme='http',
            channel_timeout=60,
            _quiet=False
        )
        
    except ImportError:
        print("\n⚠️  Waitress not installed! Using Flask dev server...")
        print("Install waitress for production: pip install waitress\n")
        run_with_flask()

def run_with_flask():
    """Run with Flask development server"""
    port = app.config.get('PORT', 8080)
    debug = app.config.get('DEBUG', False)
    
    print("\n⚠️  DEVELOPMENT MODE - Using Flask dev server")
    print("="*70)
    print(f"🎯 Server: http://0.0.0.0:{port}")
    print(f"💡 Health: http://0.0.0.0:{port}/health")
    print(f"🐛 Debug: {debug}")
    print("="*70 + "\n")
    
    app.run(
        host='0.0.0.0',
        port=port,
        debug=debug,
        use_reloader=debug
    )

if __name__ == "__main__":
    print_startup_info()
    
    # Determine which server to use
    env = os.getenv('FLASK_ENV', 'production').lower()
    force_dev = '--development' in sys.argv or '--dev' in sys.argv
    force_prod = '--production' in sys.argv or '--prod' in sys.argv
    
    # Check if waitress is available
    try:
        import waitress
        has_waitress = True
    except ImportError:
        has_waitress = False
    
    # Decision logic
    if force_dev:
        run_with_flask()
    elif force_prod:
        if has_waitress:
            run_with_waitress()
        else:
            print("\n⚠️  Waitress not installed, falling back to Flask dev server")
            run_with_flask()
    elif env == 'development':
        run_with_flask()
    else:
        # Production mode (default for cloud platforms)
        if has_waitress:
            run_with_waitress()
        else:
            # Cloud platforms without waitress fall back to Flask
            print("\n⚠️  Production mode without Waitress")
            run_with_flask()
