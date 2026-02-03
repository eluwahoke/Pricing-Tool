from flask_sqlalchemy import SQLAlchemy

# Create the db instance
db = SQLAlchemy()

# Import models after db is created to avoid circular imports
def register_models():
    from .users import User
    from .quote import Quote
    return User, Quote

# Make them available at the package level
__all__ = ['db']