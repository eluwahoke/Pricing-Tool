# app/models/config.py
from ..extensions import db
from datetime import datetime


class SelectOption(db.Model):
    """Model for dropdown select options"""
    __tablename__ = "select_options"

    id = db.Column(db.Integer, primary_key=True)
    category = db.Column(db.String(50), nullable=False, index=True)
    value = db.Column(db.String(100), nullable=False)
    label = db.Column(db.String(200), nullable=False)
    active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )

    __table_args__ = (
        db.UniqueConstraint('category', 'value', name='uq_category_value'),
    )

    def __repr__(self):
        return f"<SelectOption {self.category}:{self.label}>"


class BaseRate(db.Model):
    """Model for base rate table"""
    __tablename__ = "base_rates"

    id = db.Column(db.Integer, primary_key=True)
    occupancy_security = db.Column(db.String(200), nullable=False)
    policy_wording = db.Column(db.String(100), nullable=False)
    base_rate = db.Column(db.Numeric(10, 6), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )

    __table_args__ = (
        db.UniqueConstraint(
            'occupancy_security',
            'policy_wording',
            name='uq_occ_sec_policy'
        ),
    )

    def __repr__(self):
        return f"<BaseRate {self.occupancy_security} - {self.policy_wording}>"


class CountryRate(db.Model):
    """Model for country loading factors"""
    __tablename__ = "country_rates"

    id = db.Column(db.Integer, primary_key=True)
    country = db.Column(db.String(100), unique=True, nullable=False, index=True)
    loading_factor = db.Column(db.Numeric(10, 6), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )

    def __repr__(self):
        return f"<CountryRate {self.country}>"


class FirstLossRate(db.Model):
    """Model for first loss scale"""
    __tablename__ = "first_loss_rates"

    id = db.Column(db.Integer, primary_key=True)
    pct_insured = db.Column(db.Numeric(5, 2), unique=True, nullable=False, index=True)
    pct_base_rate = db.Column(db.Numeric(5, 2), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )

    def __repr__(self):
        return f"<FirstLossRate {self.pct_insured}% - {self.pct_base_rate}%>"