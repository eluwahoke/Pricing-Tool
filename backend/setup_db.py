#!/usr/bin/env python3
"""
Database setup script for PVT Pricing Tool
This script creates all necessary database tables
"""
import sys
import os

# Add project to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

print("\n" + "="*60)
print("🗄️  Database Setup for PVT Pricing Tool")
print("="*60)

# Import app factory
try:
    from __init__ import create_app
except ImportError:
    from app import create_app

from extensions import db

# Create app
app = create_app()

with app.app_context():
    print("\n1️⃣  Checking database connection...")
    try:
        db.session.execute(db.text('SELECT 1'))
        print("   ✅ Database connection successful")
    except Exception as e:
        print(f"   ❌ Database connection failed: {e}")
        print("\n   Make sure PostgreSQL is running:")
        print("   sudo systemctl start postgresql")
        sys.exit(1)
    
    print("\n2️⃣  Creating database tables...")
    try:
        # Import all models to ensure they're registered
        from users import User
        from quote import Quote
        
        # Create all tables
        db.create_all()
        print("   ✅ Tables created successfully")
        
        # List created tables
        inspector = db.inspect(db.engine)
        tables = inspector.get_table_names()
        print(f"\n   📋 Created tables ({len(tables)}):")
        for table in sorted(tables):
            print(f"      - {table}")
    
    except Exception as e:
        print(f"   ❌ Error creating tables: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
    
    print("\n3️⃣  Checking for existing users...")
    try:
        from users import User
        user_count = db.session.query(User).count()
        print(f"   📊 Found {user_count} users in database")
        
        if user_count == 0:
            print("\n4️⃣  Creating default admin user...")
            from extensions import bcrypt
            from uuid import uuid4
            
            admin_user = User(
                id=uuid4(),
                username='admin',
                email='admin@example.com',
                password=bcrypt.generate_password_hash('admin123').decode('utf-8'),
                regional_office='Cairo',
                is_admin=True
            )
            
            db.session.add(admin_user)
            db.session.commit()
            
            print("   ✅ Default admin user created:")
            print("      Username: admin")
            print("      Password: admin123")
            print("      Regional Office: Cairo")
            print("\n      ⚠️  IMPORTANT: Change this password after first login!")
    
    except Exception as e:
        print(f"   ❌ Error checking/creating users: {e}")
        import traceback
        traceback.print_exc()

print("\n" + "="*60)
print("✅ Database setup complete!")
print("="*60)
print("\n🚀 You can now start the server:")
print("   python3 run.py")
print("\n🌐 Or test the API:")
print("   curl http://localhost:8080/health")
print("   curl http://localhost:8080/api/users")
print("="*60 + "\n")
