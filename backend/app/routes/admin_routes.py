# app/routes/admin_routes.py - Enhanced with CSV import/export
from flask import Blueprint, request, jsonify, send_file
from ..extensions import db
from ..models.config import SelectOption, BaseRate, CountryRate, FirstLossRate
from sqlalchemy.exc import IntegrityError
import traceback
import pandas as pd
import io
from datetime import datetime

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


# ============================================================================
# CSV EXPORT ENDPOINTS
# ============================================================================

@admin_bp.route("/export/select-options", methods=["GET"])
def export_select_options():
    """Export all select options to CSV"""
    try:
        options = SelectOption.query.order_by(SelectOption.category, SelectOption.label).all()
        
        data = [{
            "category": opt.category,
            "value": opt.value,
            "label": opt.label,
            "active": opt.active
        } for opt in options]
        
        df = pd.DataFrame(data)
        
        # Create CSV in memory
        output = io.BytesIO()
        df.to_csv(output, index=False)
        output.seek(0)
        
        return send_file(
            output,
            mimetype='text/csv',
            as_attachment=True,
            download_name=f'select_options_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        )
    except Exception as e:
        print(f"❌ Error exporting select options: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/export/base-rates", methods=["GET"])
def export_base_rates():
    """Export all base rates to CSV"""
    try:
        rates = BaseRate.query.order_by(BaseRate.occupancy_security).all()
        
        data = [{
            "OCCUPANCY_SECURITY": rate.occupancy_security,
            "POLICY_WORDING": rate.policy_wording,
            "BASE_RATE": float(rate.base_rate)
        } for rate in rates]
        
        df = pd.DataFrame(data)
        
        output = io.BytesIO()
        df.to_csv(output, index=False)
        output.seek(0)
        
        return send_file(
            output,
            mimetype='text/csv',
            as_attachment=True,
            download_name=f'base_rates_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        )
    except Exception as e:
        print(f"❌ Error exporting base rates: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/export/country-rates", methods=["GET"])
def export_country_rates():
    """Export all country rates to CSV"""
    try:
        rates = CountryRate.query.order_by(CountryRate.country).all()
        
        data = [{
            "COUNTRY": rate.country,
            "BASE_RATE": float(rate.loading_factor)
        } for rate in rates]
        
        df = pd.DataFrame(data)
        
        output = io.BytesIO()
        df.to_csv(output, index=False)
        output.seek(0)
        
        return send_file(
            output,
            mimetype='text/csv',
            as_attachment=True,
            download_name=f'country_loading_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        )
    except Exception as e:
        print(f"❌ Error exporting country rates: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/export/first-loss-rates", methods=["GET"])
def export_first_loss_rates():
    """Export all first loss rates to CSV"""
    try:
        rates = FirstLossRate.query.order_by(FirstLossRate.pct_insured).all()
        
        data = [{
            "PCT_TOTAL_INSURED_VALUE": float(rate.pct_insured),
            "PCT_BASE_RATE": float(rate.pct_base_rate)
        } for rate in rates]
        
        df = pd.DataFrame(data)
        
        output = io.BytesIO()
        df.to_csv(output, index=False)
        output.seek(0)
        
        return send_file(
            output,
            mimetype='text/csv',
            as_attachment=True,
            download_name=f'first_loss_scale_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        )
    except Exception as e:
        print(f"❌ Error exporting first loss rates: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# ============================================================================
# CSV IMPORT ENDPOINTS
# ============================================================================

@admin_bp.route("/import/select-options", methods=["POST"])
def import_select_options():
    """Import select options from CSV file"""
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({"error": "File must be a CSV"}), 400
        
        # Read CSV
        df = pd.read_csv(file)
        
        # Validate columns
        required_cols = ['category', 'value', 'label']
        if not all(col in df.columns for col in required_cols):
            return jsonify({"error": f"CSV must contain columns: {', '.join(required_cols)}"}), 400
        
        # Import data
        added = 0
        updated = 0
        errors = []
        
        for _, row in df.iterrows():
            try:
                category = str(row['category']).strip()
                value = str(row['value']).strip()
                label = str(row['label']).strip()
                active = row.get('active', True)
                
                # Convert active to boolean if it's a string
                if isinstance(active, str):
                    active = active.lower() in ['true', '1', 'yes', 'active']
                
                # Check if exists
                existing = SelectOption.query.filter_by(
                    category=category,
                    value=value
                ).first()
                
                if existing:
                    existing.label = label
                    existing.active = bool(active)
                    updated += 1
                else:
                    option = SelectOption(
                        category=category,
                        value=value,
                        label=label,
                        active=bool(active)
                    )
                    db.session.add(option)
                    added += 1
                    
            except Exception as e:
                errors.append(f"Row error: {str(e)}")
        
        db.session.commit()
        
        return jsonify({
            "success": True,
            "added": added,
            "updated": updated,
            "errors": errors
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error importing select options: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/import/base-rates", methods=["POST"])
def import_base_rates():
    """Import base rates from CSV file"""
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({"error": "File must be a CSV"}), 400
        
        df = pd.read_csv(file)
        
        # Validate columns
        required_cols = ['OCCUPANCY_SECURITY', 'POLICY_WORDING', 'BASE_RATE']
        if not all(col in df.columns for col in required_cols):
            return jsonify({"error": f"CSV must contain columns: {', '.join(required_cols)}"}), 400
        
        added = 0
        updated = 0
        errors = []
        
        for _, row in df.iterrows():
            try:
                occ_sec = str(row['OCCUPANCY_SECURITY']).strip()
                policy = str(row['POLICY_WORDING']).strip()
                rate = float(row['BASE_RATE'])
                
                existing = BaseRate.query.filter_by(
                    occupancy_security=occ_sec,
                    policy_wording=policy
                ).first()
                
                if existing:
                    existing.base_rate = rate
                    updated += 1
                else:
                    base_rate = BaseRate(
                        occupancy_security=occ_sec,
                        policy_wording=policy,
                        base_rate=rate
                    )
                    db.session.add(base_rate)
                    added += 1
                    
            except Exception as e:
                errors.append(f"Row error: {str(e)}")
        
        db.session.commit()
        
        return jsonify({
            "success": True,
            "added": added,
            "updated": updated,
            "errors": errors
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error importing base rates: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/import/country-rates", methods=["POST"])
def import_country_rates():
    """Import country rates from CSV file"""
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({"error": "File must be a CSV"}), 400
        
        df = pd.read_csv(file)
        
        required_cols = ['COUNTRY', 'BASE_RATE']
        if not all(col in df.columns for col in required_cols):
            return jsonify({"error": f"CSV must contain columns: {', '.join(required_cols)}"}), 400
        
        added = 0
        updated = 0
        errors = []
        
        for _, row in df.iterrows():
            try:
                country = str(row['COUNTRY']).strip()
                loading = float(row['BASE_RATE'])
                
                existing = CountryRate.query.filter_by(country=country).first()
                
                if existing:
                    existing.loading_factor = loading
                    updated += 1
                else:
                    rate = CountryRate(
                        country=country,
                        loading_factor=loading
                    )
                    db.session.add(rate)
                    added += 1
                    
            except Exception as e:
                errors.append(f"Row error: {str(e)}")
        
        db.session.commit()
        
        return jsonify({
            "success": True,
            "added": added,
            "updated": updated,
            "errors": errors
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error importing country rates: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/import/first-loss-rates", methods=["POST"])
def import_first_loss_rates():
    """Import first loss rates from CSV file"""
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({"error": "File must be a CSV"}), 400
        
        df = pd.read_csv(file)
        
        required_cols = ['PCT_TOTAL_INSURED_VALUE', 'PCT_BASE_RATE']
        if not all(col in df.columns for col in required_cols):
            return jsonify({"error": f"CSV must contain columns: {', '.join(required_cols)}"}), 400
        
        added = 0
        updated = 0
        errors = []
        
        for _, row in df.iterrows():
            try:
                pct_insured = float(row['PCT_TOTAL_INSURED_VALUE'])
                pct_rate = float(row['PCT_BASE_RATE'])
                
                existing = FirstLossRate.query.filter_by(pct_insured=pct_insured).first()
                
                if existing:
                    existing.pct_base_rate = pct_rate
                    updated += 1
                else:
                    rate = FirstLossRate(
                        pct_insured=pct_insured,
                        pct_base_rate=pct_rate
                    )
                    db.session.add(rate)
                    added += 1
                    
            except Exception as e:
                errors.append(f"Row error: {str(e)}")
        
        db.session.commit()
        
        return jsonify({
            "success": True,
            "added": added,
            "updated": updated,
            "errors": errors
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error importing first loss rates: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# ============================================================================
# EXISTING CRUD OPERATIONS (Keep all the existing endpoints)
# ============================================================================

@admin_bp.route("/select-options", methods=["GET"])
def get_select_options():
    """Get all select options"""
    try:
        options = SelectOption.query.order_by(SelectOption.category, SelectOption.label).all()
        return jsonify([{
            "id": opt.id,
            "category": opt.category,
            "value": opt.value,
            "label": opt.label,
            "active": opt.active
        } for opt in options]), 200
    except Exception as e:
        print(f"❌ Error fetching select options: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/select-options/by-category/<category>", methods=["GET"])
def get_select_options_by_category(category):
    """Get select options for a specific category"""
    try:
        options = SelectOption.query.filter_by(
            category=category,
            active=True
        ).order_by(SelectOption.label).all()
        
        return jsonify([{
            "value": opt.value,
            "label": opt.label
        } for opt in options]), 200
    except Exception as e:
        print(f"❌ Error fetching options for category {category}: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/select-options", methods=["POST"])
def create_select_option():
    """Create a new select option"""
    try:
        data = request.get_json()
        
        required = ["category", "value", "label"]
        for field in required:
            if not data.get(field):
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        existing = SelectOption.query.filter_by(
            category=data["category"],
            value=data["value"]
        ).first()
        
        if existing:
            return jsonify({"error": "Option with this category and value already exists"}), 409
        
        option = SelectOption(
            category=data["category"],
            value=data["value"],
            label=data["label"],
            active=data.get("active", True)
        )
        
        db.session.add(option)
        db.session.commit()
        
        return jsonify({
            "id": option.id,
            "category": option.category,
            "value": option.value,
            "label": option.label,
            "active": option.active
        }), 201
        
    except IntegrityError as e:
        db.session.rollback()
        return jsonify({"error": "Database constraint violation"}), 409
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error creating select option: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/select-options/<int:option_id>", methods=["PUT"])
def update_select_option(option_id):
    """Update a select option"""
    try:
        option = SelectOption.query.get(option_id)
        if not option:
            return jsonify({"error": "Option not found"}), 404
        
        data = request.get_json()
        
        if "category" in data:
            option.category = data["category"]
        if "value" in data:
            option.value = data["value"]
        if "label" in data:
            option.label = data["label"]
        if "active" in data:
            option.active = data["active"]
        
        db.session.commit()
        
        return jsonify({
            "id": option.id,
            "category": option.category,
            "value": option.value,
            "label": option.label,
            "active": option.active
        }), 200
        
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Database constraint violation"}), 409
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error updating select option: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/select-options/<int:option_id>", methods=["DELETE"])
def delete_select_option(option_id):
    """Delete a select option"""
    try:
        option = SelectOption.query.get(option_id)
        if not option:
            return jsonify({"error": "Option not found"}), 404
        
        db.session.delete(option)
        db.session.commit()
        
        return jsonify({"message": "Option deleted successfully"}), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error deleting select option: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# Keep all other existing CRUD endpoints for base_rates, country_rates, first_loss_rates...

# (Copy them from your original admin_routes.py)



# ============================================================================
# BASE RATES CRUD (existing - keep as is)
# ============================================================================

@admin_bp.route("/base-rates", methods=["GET"])
def get_base_rates():
    """Get all base rates"""
    try:
        rates = BaseRate.query.order_by(BaseRate.occupancy_security).all()
        return jsonify([{
            "id": rate.id,
            "occupancy_security": rate.occupancy_security,
            "policy_wording": rate.policy_wording,
            "base_rate": float(rate.base_rate)
        } for rate in rates]), 200
    except Exception as e:
        print(f"❌ Error fetching base rates: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/base-rates", methods=["POST"])
def create_base_rate():
    """Create a new base rate"""
    try:
        data = request.get_json()
        
        required = ["occupancy_security", "policy_wording", "base_rate"]
        for field in required:
            if not data.get(field):
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        existing = BaseRate.query.filter_by(
            occupancy_security=data["occupancy_security"],
            policy_wording=data["policy_wording"]
        ).first()
        
        if existing:
            return jsonify({"error": "Rate with this combination already exists"}), 409
        
        rate = BaseRate(
            occupancy_security=data["occupancy_security"],
            policy_wording=data["policy_wording"],
            base_rate=float(data["base_rate"])
        )
        
        db.session.add(rate)
        db.session.commit()
        
        return jsonify({
            "id": rate.id,
            "occupancy_security": rate.occupancy_security,
            "policy_wording": rate.policy_wording,
            "base_rate": float(rate.base_rate)
        }), 201
        
    except (ValueError, TypeError) as e:
        return jsonify({"error": "Invalid base_rate value"}), 400
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Database constraint violation"}), 409
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error creating base rate: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/base-rates/<int:rate_id>", methods=["PUT"])
def update_base_rate(rate_id):
    """Update a base rate"""
    try:
        rate = BaseRate.query.get(rate_id)
        if not rate:
            return jsonify({"error": "Rate not found"}), 404
        
        data = request.get_json()
        
        if "occupancy_security" in data:
            rate.occupancy_security = data["occupancy_security"]
        if "policy_wording" in data:
            rate.policy_wording = data["policy_wording"]
        if "base_rate" in data:
            rate.base_rate = float(data["base_rate"])
        
        db.session.commit()
        
        return jsonify({
            "id": rate.id,
            "occupancy_security": rate.occupancy_security,
            "policy_wording": rate.policy_wording,
            "base_rate": float(rate.base_rate)
        }), 200
        
    except (ValueError, TypeError):
        db.session.rollback()
        return jsonify({"error": "Invalid base_rate value"}), 400
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Database constraint violation"}), 409
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error updating base rate: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/base-rates/<int:rate_id>", methods=["DELETE"])
def delete_base_rate(rate_id):
    """Delete a base rate"""
    try:
        rate = BaseRate.query.get(rate_id)
        if not rate:
            return jsonify({"error": "Rate not found"}), 404
        
        db.session.delete(rate)
        db.session.commit()
        
        return jsonify({"message": "Rate deleted successfully"}), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error deleting base rate: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# ============================================================================
# COUNTRY RATES CRUD (existing - keep as is)
# ============================================================================

@admin_bp.route("/country-rates", methods=["GET"])
def get_country_rates():
    """Get all country rates"""
    try:
        rates = CountryRate.query.order_by(CountryRate.country).all()
        return jsonify([{
            "id": rate.id,
            "country": rate.country,
            "loading_factor": float(rate.loading_factor)
        } for rate in rates]), 200
    except Exception as e:
        print(f"❌ Error fetching country rates: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/country-rates", methods=["POST"])
def create_country_rate():
    """Create a new country rate"""
    try:
        data = request.get_json()
        
        required = ["country", "loading_factor"]
        for field in required:
            if not data.get(field):
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        existing = CountryRate.query.filter_by(country=data["country"]).first()
        if existing:
            return jsonify({"error": "Country already exists"}), 409
        
        rate = CountryRate(
            country=data["country"],
            loading_factor=float(data["loading_factor"])
        )
        
        db.session.add(rate)
        db.session.commit()
        
        return jsonify({
            "id": rate.id,
            "country": rate.country,
            "loading_factor": float(rate.loading_factor)
        }), 201
        
    except (ValueError, TypeError):
        return jsonify({"error": "Invalid loading_factor value"}), 400
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Database constraint violation"}), 409
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error creating country rate: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/country-rates/<int:rate_id>", methods=["PUT"])
def update_country_rate(rate_id):
    """Update a country rate"""
    try:
        rate = CountryRate.query.get(rate_id)
        if not rate:
            return jsonify({"error": "Rate not found"}), 404
        
        data = request.get_json()
        
        if "country" in data:
            rate.country = data["country"]
        if "loading_factor" in data:
            rate.loading_factor = float(data["loading_factor"])
        
        db.session.commit()
        
        return jsonify({
            "id": rate.id,
            "country": rate.country,
            "loading_factor": float(rate.loading_factor)
        }), 200
        
    except (ValueError, TypeError):
        db.session.rollback()
        return jsonify({"error": "Invalid loading_factor value"}), 400
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Database constraint violation"}), 409
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error updating country rate: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/country-rates/<int:rate_id>", methods=["DELETE"])
def delete_country_rate(rate_id):
    """Delete a country rate"""
    try:
        rate = CountryRate.query.get(rate_id)
        if not rate:
            return jsonify({"error": "Rate not found"}), 404
        
        db.session.delete(rate)
        db.session.commit()
        
        return jsonify({"message": "Rate deleted successfully"}), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error deleting country rate: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# ============================================================================
# FIRST LOSS RATES CRUD (existing - keep as is)
# ============================================================================

@admin_bp.route("/first-loss-rates", methods=["GET"])
def get_first_loss_rates():
    """Get all first loss rates"""
    try:
        rates = FirstLossRate.query.order_by(FirstLossRate.pct_insured).all()
        return jsonify([{
            "id": rate.id,
            "pct_insured": float(rate.pct_insured),
            "pct_base_rate": float(rate.pct_base_rate)
        } for rate in rates]), 200
    except Exception as e:
        print(f"❌ Error fetching first loss rates: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/first-loss-rates", methods=["POST"])
def create_first_loss_rate():
    """Create a new first loss rate"""
    try:
        data = request.get_json()
        
        required = ["pct_insured", "pct_base_rate"]
        for field in required:
            if not data.get(field):
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        existing = FirstLossRate.query.filter_by(
            pct_insured=float(data["pct_insured"])
        ).first()
        
        if existing:
            return jsonify({"error": "Entry with this pct_insured already exists"}), 409
        
        rate = FirstLossRate(
            pct_insured=float(data["pct_insured"]),
            pct_base_rate=float(data["pct_base_rate"])
        )
        
        db.session.add(rate)
        db.session.commit()
        
        return jsonify({
            "id": rate.id,
            "pct_insured": float(rate.pct_insured),
            "pct_base_rate": float(rate.pct_base_rate)
        }), 201
        
    except (ValueError, TypeError):
        return jsonify({"error": "Invalid numeric value"}), 400
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Database constraint violation"}), 409
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error creating first loss rate: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/first-loss-rates/<int:rate_id>", methods=["PUT"])
def update_first_loss_rate(rate_id):
    """Update a first loss rate"""
    try:
        rate = FirstLossRate.query.get(rate_id)
        if not rate:
            return jsonify({"error": "Rate not found"}), 404
        
        data = request.get_json()
        
        if "pct_insured" in data:
            rate.pct_insured = float(data["pct_insured"])
        if "pct_base_rate" in data:
            rate.pct_base_rate = float(data["pct_base_rate"])
        
        db.session.commit()
        
        return jsonify({
            "id": rate.id,
            "pct_insured": float(rate.pct_insured),
            "pct_base_rate": float(rate.pct_base_rate)
        }), 200
        
    except (ValueError, TypeError):
        db.session.rollback()
        return jsonify({"error": "Invalid numeric value"}), 400
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Database constraint violation"}), 409
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error updating first loss rate: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@admin_bp.route("/first-loss-rates/<int:rate_id>", methods=["DELETE"])
def delete_first_loss_rate(rate_id):
    """Delete a first loss rate"""
    try:
        rate = FirstLossRate.query.get(rate_id)
        if not rate:
            return jsonify({"error": "Rate not found"}), 404
        
        db.session.delete(rate)
        db.session.commit()
        
        return jsonify({"message": "Rate deleted successfully"}), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error deleting first loss rate: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500