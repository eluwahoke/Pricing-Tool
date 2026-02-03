# run.py
from app.app import create_app

if __name__ == "__main__":
    app = create_app()
    print("Starting Flask server...")
    print("API endpoints available at:")
    print("  GET  http://localhost:8080/api/quotes")
    print("  POST http://localhost:8080/api/quotes")
    print("  GET  http://localhost:8080/api/users")
    print("  GET  http://localhost:8080/health")
    
    app.run(host='0.0.0.0', port=8080, debug=True)
