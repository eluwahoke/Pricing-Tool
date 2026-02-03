import re
from datetime import datetime
from sqlalchemy.exc import IntegrityError
from ..models.quote import Quote
from ..extensions import db


def generate_reference_number(insured: str) -> str:
    year = datetime.utcnow().year
    insured_prefix = re.sub(
        r'[^A-Z0-9]',
        '',
        insured.upper().split()[0] if insured else "UNKNOWN"
    )

    # NOTE: count is advisory only
    existing_count = (
        db.session.query(Quote)
        .filter(Quote.reference_number.like(f"{insured_prefix}-{year}-%"))
        .count()
    )

    sequence = str(existing_count + 1).zfill(3)
    return f"{insured_prefix}-{year}-{sequence}"


def create_quote_atomic(*, insured, user_id, regional_office, payload):
    """
    Safely creates a quote with retry on collision.
    user_id should be a UUID object or string representation of UUID
    """
    for _ in range(5):
        try:
            reference_number = generate_reference_number(insured)

            quote = Quote(
                reference_number=reference_number,
                user_id=user_id,  # Can be UUID object or string
                regional_office=regional_office,
                data=payload
            )

            db.session.add(quote)
            db.session.commit()
            return quote

        except IntegrityError:
            db.session.rollback()

    raise RuntimeError("Failed to generate unique reference number")