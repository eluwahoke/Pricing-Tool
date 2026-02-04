# app/config.py - Cloud Deployment Optimized
"""
Application configuration for both local and cloud deployment
"""
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    """Base configuration"""
    
    # Flask
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
    
    # Database
    # Railway, Render, and Heroku set DATABASE_URL automatically
    DATABASE_URL = os.getenv('DATABASE_URL')
    
    # Handle both postgres:// and postgresql:// URLs
    # (Heroku uses postgres://, SQLAlchemy needs postgresql://)
    if DATABASE_URL and DATABASE_URL.startswith('postgres://'):
        DATABASE_URL = DATABASE_URL.replace('postgres://', 'postgresql://', 1)
    
    SQLALCHEMY_DATABASE_URI = DATABASE_URL or \
        'postgresql://postgres:postgres@localhost:5432/pvt_pricing_tool'
    
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_pre_ping': True,  # Verify connections before using
        'pool_recycle': 300,    # Recycle connections after 5 minutes
    }
    
    # CORS - Allow requests from multiple origins
    # Add your production URLs here
    CORS_ORIGINS = os.getenv('CORS_ORIGINS', '').split(',') if os.getenv('CORS_ORIGINS') else [
        'http://localhost',
        'http://localhost:80',
        'http://localhost:5173',
        'http://127.0.0.1',
        'http://127.0.0.1:80',
        'http://127.0.0.1:5173',
    ]
    
    # Remove empty strings from CORS origins
    CORS_ORIGINS = [origin.strip() for origin in CORS_ORIGINS if origin.strip()]
    
    # JSON settings
    JSON_SORT_KEYS = False
    JSONIFY_PRETTYPRINT_REGULAR = True
    
    # Port (for cloud platforms)
    PORT = int(os.getenv('PORT', 8080))
    
    # Debug mode (never enable in production!)
    DEBUG = os.getenv('DEBUG', 'False').lower() == 'true'
