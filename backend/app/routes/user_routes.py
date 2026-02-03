# app/routes/user_routes.py
from flask import Blueprint, request, jsonify
from uuid import uuid4
from sqlalchemy import func
from ..extensions import db, bcrypt    
from ..models.users import User 

user_bp = Blueprint("users", __name__, url_prefix="/api")

def find_user(username=None, email=None):
    """Find user with case-insensitive lookup"""
    if username:
        return User.query.filter(func.lower(User.username) == func.lower(username)).first()
    if email:
        return User.query.filter(func.lower(User.email) == func.lower(email)).first()
    return None

@user_bp.route("/users", methods=["GET"])
def get_users():
    users = User.query.all()
    return jsonify({
        "users": [
            {
                "username": u.username, 
                "email": u.email, 
                "regionalOffice": u.regional_office,
                "isAdmin": u.is_admin  # ✅ Include admin status
            }
            for u in users
        ]
    }), 200

@user_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    username = data.get("username", "").strip()
    password = data.get("password")
    regional_office = data.get("regionalOffice")
    is_admin = data.get("isAdmin", False)  # ✅ Optional admin flag (defaults to False)

    if not username or not password or not regional_office:
        return jsonify({"success": False, "message": "All fields are required"}), 400

    # Check if username exists (case-insensitive)
    if find_user(username=username):
        return jsonify({"success": False, "message": "Username already exists"}), 400

    email = f"{username.lower()}@example.com"  # Store email in lowercase
    hashed_password = bcrypt.generate_password_hash(password).decode("utf-8")

    new_user = User(
        id=uuid4(),
        username=username.lower(),
        email=email,
        password=hashed_password,
        regional_office=regional_office,
        is_admin=is_admin  # ✅ Set admin status
    )
    db.session.add(new_user)
    db.session.commit()

    return jsonify({"success": True, "message": "User registered successfully"}), 201



# ✅ NEW: Get underwriters by regional office
@user_bp.route("/underwriters", methods=["GET"])
def get_underwriters():
    """
    Get list of underwriters filtered by regional office
    
    Query Parameters:
        regional_office (required): Regional office to filter by
    
    Returns:
        JSON array of underwriters with value/label format for Select component
    
    Example:
        GET /api/underwriters?regional_office=Cairo
    """
    regional_office = request.args.get('regional_office')
    
    if not regional_office:
        return jsonify({
            "success": False, 
            "message": "regional_office parameter is required"
        }), 400
    
    try:
        # Query users by regional office, excluding admins if needed
        underwriters = User.query.filter_by(
            regional_office=regional_office
        ).order_by(User.username).all()
        
        return jsonify({
            "success": True,
            "underwriters": [
                {
                    "value": u.username,
                    "label": u.username.replace('.', ' ').title(),
                    "fullName": u.username.replace('.', ' ').title()
                }
                for u in underwriters
            ]
        }), 200
        
    except Exception as e:
        print(f"❌ Error fetching underwriters: {e}")
        return jsonify({
            "success": False, 
            "message": str(e)
        }), 500


@user_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    username = data.get("username", "").strip()
    password = data.get("password")
    
    if not username or not password:
        return jsonify({"success": False, "message": "Username and password required"}), 400
    
    # Case-insensitive username lookup
    user = find_user(username=username)
    if not user or not bcrypt.check_password_hash(user.password, password):
        return jsonify({"success": False, "message": "Invalid credentials"}), 401

    return jsonify({
        "success": True,
        "user": {
            "id": str(user.id),
            "username": user.username,
            "regionalOffice": user.regional_office,
            "isAdmin": user.is_admin  # ✅ Include admin status in login response
        }
    }), 200

@user_bp.route("/reset-password", methods=["POST"])
def reset_password():
    data = request.get_json() or {}
    email = data.get("email", "").strip()
    new_password = data.get("newPassword")

    if not email or not new_password:
        return jsonify({"success": False, "message": "Email and new password required"}), 400

    # Case-insensitive email lookup
    user = find_user(email=email)
    if not user:
        return jsonify({"success": False, "message": "User not found"}), 404

    user.password = bcrypt.generate_password_hash(new_password).decode("utf-8")
    db.session.commit()

    return jsonify({"success": True, "message": "Password reset successfully"}), 200

# ✅ NEW: Admin-only endpoint to promote users to admin
@user_bp.route("/users/<user_id>/promote", methods=["PUT"])
def promote_user(user_id):
    """Promote a user to admin (admin-only operation)"""
    # In a real app, you'd check if the requesting user is an admin
    # For now, this is a simple implementation
    
    try:
        from uuid import UUID
        user = User.query.get(UUID(user_id))
        
        if not user:
            return jsonify({"success": False, "message": "User not found"}), 404
        
        user.is_admin = True
        db.session.commit()
        
        return jsonify({
            "success": True, 
            "message": f"User {user.username} promoted to admin"
        }), 200
        
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500