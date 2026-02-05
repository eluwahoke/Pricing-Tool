# app/config.py
"""
Application configuration
"""
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

class Config:
    """Base configuration"""
    
    # Flask
    SECRET_KEY = os.getenv('SECRET_KEY', 'rxNMvHbmGzIhgUgOBsbnToUTvPgBsXz')
    
    # Database
    SQLALCHEMY_DATABASE_URI = os.getenv(
        'DATABASE_URL',
        'postgresql://postgres:rxNMvHbmGzIhgUgOBsbnToUTvPgBsXzf@switchyard.proxy.rlwy.net:44342/railway'
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # CORS - Allow multiple origins
    CORS_ORIGINS = [
        'http://localhost',
        'http://localhost:80',
        'http://localhost:5173',
        'http://127.0.0.1',
        'http://127.0.0.1:80',
        'http://127.0.0.1:5173'
        'https://react-pricing-tool.vercel.app/'
    ]
    
    # JSON settings
    JSON_SORT_KEYS = False
    JSONIFY_PRETTYPRINT_REGULAR = True