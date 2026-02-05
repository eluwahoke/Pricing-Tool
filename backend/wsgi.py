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
    # Get port from environment (Railway sets this)
    port = int(os.environ.get('PORT', 8080))
    
    print("=" * 70)
    print("🚀 PVT PRICING TOOL - PRODUCTION SERVER")
    print("=" * 70)
    print(f"📅 Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"📍 Port: {port}")
    print(f"📝 Health Check: /health")
    print("=" * 70)
    print()
    
    try:
        # Start Waitress WSGI server
        # IMPORTANT: Bind to 0.0.0.0 for Railway
        serve(
            app,
            host='0.0.0.0',  # Changed from 127.0.0.1
            port=port,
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