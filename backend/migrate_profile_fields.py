"""
Migration script: Add profile fields to users table
Run once: python migrate_profile_fields.py
"""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))

from app.app import create_app
from app.extensions import db
from sqlalchemy import text

app = create_app()

with app.app_context():
    with db.engine.connect() as conn:
        # Add new columns (IF NOT EXISTS prevents errors if already added)
        columns = [
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name VARCHAR(120)",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_id VARCHAR(50)",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS job_title VARCHAR(100) DEFAULT 'Underwriter'",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS department VARCHAR(100)",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login TIMESTAMP",
        ]
        
        for sql in columns:
            print(f"Running: {sql}")
            conn.execute(text(sql))
        
        conn.commit()
        print("\n✅ Migration complete! Profile fields added to users table.")
