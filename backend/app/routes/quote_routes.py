# quote_routes.py - Updated with CORS preflight support
from flask import Blueprint, request, jsonify
from ..extensions import db
from ..models.quote import Quote
from ..models.users import User
from ..services.premium_calculator import calculate_premium
from sqlalchemy.exc import IntegrityError
from datetime import datetime
from uuid import uuid4, UUID
from ..services.quote_service import create_quote_atomic
import traceback


quote_bp = Blueprint("quote_bp", __name__)


# --- calculate premium ---
@quote_bp.route("/api/calculate-premium", methods=["POST", "OPTIONS"])  # ← Added OPTIONS
def calculate_premium_route():
    # Handle CORS preflight
    if request.method == "OPTIONS":
        return "", 204
    
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "message": "No data provided"}), 400
        
    try:
        calculations = calculate_premium(data)
        return jsonify({"success": True, "calculations": calculations}), 200
        
    except Exception as e:
        print(f"❌ Error calculating premium: {str(e)}")
        traceback.print_exc()
        return jsonify({"success": False, "message": str(e)}), 500


# --- save quote ---
@quote_bp.route("/api/quotes", methods=["POST", "OPTIONS"])  # ← Added OPTIONS
def save_quote():
    """Save a new quote to the database."""
    
    # Handle CORS preflight
    if request.method == "OPTIONS":
        return "", 204
    
    print("\n" + "="*60)
    print("📝 SAVE QUOTE REQUEST RECEIVED")
    print("="*60)
    
    data = request.get_json()
    
    if not data:
        print("❌ No data provided")
        return jsonify({
            "success": False,
            "message": "No data provided"
        }), 400

    try:
        # Extract fields with defaults
        insured = data.get("insured", "UNKNOWN")
        username = data.get("username", "system")
        regional_office = data.get("regionalOffice", "")
        quote_payload = data.get("quote_payload", {})
        
        print(f"📌 Insured: {insured}")
        print(f"📌 Username: {username}")
        print(f"📌 Regional Office: {regional_office}")
        
        # Get user by username to retrieve user_id (UUID)
        user = User.query.filter_by(username=username).first()
        
        if not user:
            print(f"❌ User '{username}' not found")
            return jsonify({
                "success": False,
                "message": f"User '{username}' not found"
            }), 404
        
        print(f"📌 User ID (UUID): {user.id}")
        print(f"📌 User Regional Office: {user.regional_office}")
        
        # Create quote with user_id (UUID)
        print("💾 Creating quote in database...")
        quote = create_quote_atomic(
            insured=insured,
            user_id=user.id,
            regional_office=user.regional_office,
            payload=quote_payload
        )
        
        print(f"✅ Quote saved successfully!")
        print(f"   - ID: {quote.id}")
        print(f"   - Reference: {quote.reference_number}")
        print(f"   - User ID: {quote.user_id}")
        print(f"   - Regional Office: {quote.regional_office}")
        print("="*60 + "\n")

        return jsonify({
            "success": True,
            "quote_id": quote.id,
            "reference_number": quote.reference_number
        }), 201

    except Exception as e:
        print(f"❌ Unexpected Error: {str(e)}")
        traceback.print_exc()
        db.session.rollback()
        return jsonify({
            "success": False,
            "message": f"Failed to save quote: {str(e)}"
        }), 500

# ... rest of your routes stay the same ...


# ✅ UPDATED: get all quotes with regional filtering
@quote_bp.route("/api/quotes", methods=["GET"])
def get_quotes():
    """
    Get quotes filtered by user's regional office.
    Admins can see all quotes if they pass ?all=true
    """
    try:
        user_id_str = request.args.get('user_id')
        show_all = request.args.get('all', 'false').lower() == 'true'
        regional_office = request.args.get('regional_office')
        
        # Start with base query
        query = Quote.query
        
        # ✅ CRITICAL: Filter by regional office unless admin requests all
        if not show_all and regional_office:
            print(f"🔍 Filtering quotes by regional office: {regional_office}")
            query = query.filter_by(regional_office=regional_office)
        elif show_all:
            print("👑 Admin mode: Showing all quotes")
        else:
            print("⚠️ Warning: No regional office filter applied")
        
        # Additional user_id filter if provided
        if user_id_str:
            try:
                user_uuid = UUID(user_id_str)
                query = query.filter_by(user_id=user_uuid)
                print(f"🔍 Filtering quotes for user_id: {user_uuid}")
            except ValueError:
                print(f"❌ Invalid UUID format: {user_id_str}")
                return jsonify({
                    "success": False,
                    "message": "Invalid user_id format"
                }), 400
            
        quotes = query.order_by(Quote.created_at.desc()).all()
        print(f"📊 Found {len(quotes)} quotes")
        
        result = []

        for q in quotes:
            # Extract nested data
            quote_payload = q.data or {}
            quote_data = quote_payload.get("quoteData", {})
            premium_calcs = quote_payload.get("premiumCalculations", {})
            
            # Helper function to safely get nested values
            def get_label(obj, default=""):
                if isinstance(obj, dict):
                    return obj.get("label", obj.get("value", default))
                return obj if obj else default
            
            # Build flattened response for table display
            flat_quote = {
                # Core identifiers
                "id": q.id,
                "reference_number": q.reference_number,
                "user_id": str(q.user_id),
                "regional_office": q.regional_office,  # ✅ Include regional office
                
                # Basic fields
                "insured": quote_data.get("insured", ""),
                "cedant": quote_data.get("cedant", ""),
                "broker": quote_data.get("broker", ""),
                "underwriter": quote_data.get("underwriter", ""),
                "city": quote_data.get("city", ""),
                "region": quote_data.get("region", ""),
                "comment": quote_data.get("comment", ""),
                
                # Dropdown fields (extract labels)
                "regionalOffice": get_label(quote_data.get("regionalOffice")),
                "currency": get_label(quote_data.get("currency")),
                "occupancy": get_label(quote_data.get("occupancy")),
                "security": get_label(quote_data.get("security")),
                "country": get_label(quote_data.get("country")),
                "uwStatus": get_label(quote_data.get("uwStatus")),
                "boa": get_label(quote_data.get("boa")),
                "policyWording": get_label(quote_data.get("policyWording")),
                "reinsuranceType": get_label(quote_data.get("reinsuranceType")),
                "projectLocation": get_label(quote_data.get("projectLocation")),
                
                # Dates
                "startDate": quote_data.get("startDate"),
                "endDate": quote_data.get("endDate"),
                
                # Location
                "latitude": quote_data.get("latitude", ""),
                "longitude": quote_data.get("longitude", ""),
                
                # Commission fields
                "ceedingCommission": quote_data.get("ceedingCommission", 0),
                "brokerage": quote_data.get("brokerage", 0),
                "tax": quote_data.get("tax", 0),
                "otherDeductions": quote_data.get("otherDeductions", 0),
                
                # Premium fields from calculations
                "calculated_premium": premium_calcs.get("final_premium", 0),
                "adjusted_premium": quote_data.get("adjustedPremium", 0),
                "discountLoadingFactor": quote_data.get("discountLoadingFactor", 0),
                "grossPremium": premium_calcs.get("gross_premium", 0),
                "netPremium": premium_calcs.get("net_premium", 0),
                "finalRate": premium_calcs.get("final_rate_percent", 0),
                "totalSumInsured": premium_calcs.get("total_sum_insured", 0),
                
                # Additional risk fields
                "warCoverageRequired": get_label(quote_data.get("warCoverageRequired")),
                "miningRisk": get_label(quote_data.get("miningRisk")),
                "governmentAsset": get_label(quote_data.get("governmentAsset")),
                "pastThreats": get_label(quote_data.get("pastThreats")),
                "constructionRisk": get_label(quote_data.get("constructionRisk")),
                "levelOfCompletion": quote_data.get("levelOfCompletion", ""),
                
                # Limits
                "terrorismLimit": quote_data.get("terrorismLimit", ""),
                "lossLimit": get_label(quote_data.get("lossLimit")),
                "propDamageLimit": get_label(quote_data.get("propDamageLimit")),
                "businessintLimit": get_label(quote_data.get("businessintLimit")),
                "arcLiability": get_label(quote_data.get("arcLiability")),
                "topLocLimit": quote_data.get("topLocLimit", ""),
                "arcShare": quote_data.get("arcShare", ""),
                
                # Policy details
                "t3i": quote_data.get("t3i", ""),
                
                # Subjectivities
                "subjective1": quote_data.get("subjective1", ""),
                "subjective2": quote_data.get("subjective2", ""),
                "subjective3": quote_data.get("subjective3", ""),
                
                # Deductibles
                "pdDeductable": get_label(quote_data.get("pdDeductable")),
                "biDeductable": get_label(quote_data.get("biDeductable")),
                "tplDeductable": get_label(quote_data.get("tplDeductable")),
                
                # Selection
                "selection": quote_data.get("premiumSelection", "original-premium"),
                
                # Timestamps
                "created_at": q.created_at.isoformat() if q.created_at else None,
                "updated_at": q.updated_at.isoformat() if q.updated_at else None,
                
                # Include full nested data for reconstruction
                "quoteData": quote_data,
                "premiumCalculations": premium_calcs,
            }
            
            result.append(flat_quote)

        return jsonify(result), 200

    except Exception as e:
        print(f"❌ Error in get_quotes: {str(e)}")
        traceback.print_exc()
        return jsonify({"success": False, "message": str(e)}), 500


# --- search quotes by reference ---
@quote_bp.route("/api/quotes/search", methods=["GET"])
def search_quotes():
    """
    Search quotes by reference number.
    ✅ Filtered by user's regional office
    """
    reference = request.args.get('reference', '')
    regional_office = request.args.get('regional_office')
    
    if not reference:
        return jsonify({"success": False, "message": "Reference parameter required"}), 400
    
    try:
        # Build query with regional filter
        query = Quote.query.filter(
            Quote.reference_number.ilike(f'%{reference}%')
        )
        
        # ✅ Filter by regional office
        if regional_office:
            query = query.filter_by(regional_office=regional_office)
            print(f"🔍 Search filtered by regional office: {regional_office}")
        
        quotes = query.order_by(Quote.created_at.desc()).all()
        
        result = []
        for q in quotes:
            quote_payload = q.data or {}
            quote_data = quote_payload.get("quoteData", {})
            premium_calcs = quote_payload.get("premiumCalculations", {})
            
            result.append({
                "id": q.id,
                "reference_number": q.reference_number,
                "user_id": str(q.user_id),
                "regional_office": q.regional_office,
                "quoteData": quote_data,
                "premiumCalculations": premium_calcs,
                "created_at": q.created_at.isoformat() if q.created_at else None,
                "updated_at": q.updated_at.isoformat() if q.updated_at else None
            })
        
        return jsonify({
            "success": True,
            "quotes": result
        }), 200
        
    except Exception as e:
        print(f"❌ Error in search_quotes: {str(e)}")
        traceback.print_exc()
        return jsonify({"success": False, "message": str(e)}), 500


# --- delete quote by reference number ---
@quote_bp.route("/api/quotes/ref/<string:reference_number>", methods=["DELETE"])
def delete_quote(reference_number):
    """
    Delete a quote.
    ✅ Should verify user owns the quote or is admin (not implemented here for simplicity)
    """
    try:
        quote = Quote.query.filter_by(reference_number=reference_number).first()
        if not quote:
            return jsonify({"success": False, "message": "Quote not found"}), 404

        db.session.delete(quote)
        db.session.commit()
        return jsonify({"success": True, "message": "Quote deleted"}), 200

    except Exception as e:
        print(f"❌ Error in delete_quote: {str(e)}")
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"success": False, "message": str(e)}), 500


# --- update quote ---
@quote_bp.route("/api/quotes/ref/<string:reference_number>", methods=["PUT"])
def update_quote(reference_number):
    """Update an existing quote"""
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "message": "No data provided"}), 400

    try:
        quote = Quote.query.filter_by(reference_number=reference_number).first()
        if not quote:
            return jsonify({"success": False, "message": "Quote not found"}), 404

        # Update the entire data payload
        quote_payload = data.get("quote_payload", {})
        quote.data = quote_payload
        quote.updated_at = datetime.utcnow()

        db.session.commit()

        return jsonify({"success": True, "message": "Quote updated"}), 200

    except Exception as e:
        print(f"❌ Error in update_quote: {str(e)}")
        traceback.print_exc()
        db.session.rollback()
        return jsonify({"success": False, "message": str(e)}), 500