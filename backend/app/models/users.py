# models/users.py
import uuid
from ..extensions import db
from sqlalchemy.dialects.postgresql import UUID

class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    username = db.Column(db.String(50), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    regional_office = db.Column(db.String(50), nullable=True)
    is_admin = db.Column(db.Boolean, default=False, nullable=False)  # ✅ NEW: Admin flag

    def __repr__(self):
        return f"<User {self.username} (Admin: {self.is_admin})>"
    
    def to_dict(self):
        """Convert user to dictionary for JSON responses"""
        return {
            'id': str(self.id),
            'username': self.username,
            'email': self.email,
            'regionalOffice': self.regional_office,
            'isAdmin': self.is_admin  # ✅ Include admin status in response
        }