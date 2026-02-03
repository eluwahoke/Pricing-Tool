"""
WSGI Entry Point for PVT Pricing Tool Backend
Production server using Waitress
"""
import sys
import os
from datetime import datetime

# Add current directory to path
sys.path.insert(0, os.path.dirname(__file__))

from waitress import serve
from app import create_app

# Create Flask application
app = create_app()

if __name__ == '__main__':
    print("=" * 70)
    print("🚀 PVT PRICING TOOL - PRODUCTION SERVER")
    print("=" * 70)
    print(f"📅 Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"📍 URL: http://localhost:8080")
    print(f"📝 Health Check: http://localhost:8080/health")
    print(f"📋 Test API: http://localhost:8080/api/test")
    print("=" * 70)
    print()
    print("Press Ctrl+C to stop the server")
    print()
    
    try:
        # Start Waitress WSGI server
        serve(
            app,
            host='127.0.0.1',  # Localhost only
            port=8080,
            threads=4,
            channel_timeout=120,
            cleanup_interval=30,
            url_scheme='http'
        )
    except KeyboardInterrupt:
        print("\n")
        print("=" * 70)
        print("🛑 Server stopped by user")
        print("=" * 70)
    except Exception as e:
        print("\n")
        print("=" * 70)
        print(f"❌ Server error: {e}")
        print("=" * 70)
        raise
