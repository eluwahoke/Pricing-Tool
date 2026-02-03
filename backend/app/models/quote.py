from ..extensions import db
from datetime import datetime
from sqlalchemy.dialects.postgresql import JSONB, UUID

class Quote(db.Model):
    __tablename__ = "quotes"

    id = db.Column(db.Integer, primary_key=True)

    reference_number = db.Column(
        db.String(100),
        unique=True,
        nullable=False,
        index=True
    )

    # ✅ Use UUID type to match database
    user_id = db.Column(
        UUID(as_uuid=True),  # Changed from String to UUID
        db.ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    regional_office = db.Column(db.String(100))

    # JSONB for Postgres
    data = db.Column(JSONB, nullable=False, default=dict)

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )

    user = db.relationship("User", backref="quotes")

    def to_dict(self):
        payload = self.data or {}

        return {
            "id": self.id,
            "reference_number": self.reference_number,
            "user_id": str(self.user_id),  # Convert UUID to string for JSON
            "regional_office": self.regional_office,
            "quoteData": payload.get("quoteData", {}),
            "premiumCalculations": payload.get("premiumCalculations", {}),
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }