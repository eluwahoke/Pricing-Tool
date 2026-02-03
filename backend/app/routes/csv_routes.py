# app/routes/csv_routes.py
"""
API routes that work directly with CSV files.
No database needed - CSV files are the source of truth.
"""

from flask import Blueprint, request, jsonify, send_file
from ..services import csv_service
import io
from datetime import datetime

csv_bp = Blueprint("csv", __name__, url_prefix="/api/csv")


# ============================================================================
# UNDERWRITERS ENDPOINTS
# ============================================================================

@csv_bp.route("/underwriters", methods=["GET"])
def get_underwriters():
    """Get all underwriters from CSV"""
    try:
        data = csv_service.read_underwriters()
        return jsonify(data), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/underwriters/<regional_office>", methods=["GET"])
def get_underwriters_by_region(regional_office):
    """Get underwriters for a specific regional office"""
    try:
        data = csv_service.read_underwriters_by_region(regional_office)
        return jsonify(data), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/export/underwriters", methods=["GET"])
def export_underwriters():
    """Export underwriters as CSV file"""
    try:
        data = csv_service.read_underwriters()
        import pandas as pd
        df = pd.DataFrame(data)
        csv_string = df.to_csv(index=False)
        
        return send_file(
            io.BytesIO(csv_string.encode()),
            mimetype='text/csv',
            as_attachment=True,
            download_name=f'underwriters_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/import/underwriters", methods=["POST"])
def import_underwriters():
    """Import underwriters from uploaded CSV"""
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({"error": "File must be a CSV"}), 400
        
        file_content = file.read().decode('utf-8')
        added, updated, errors = csv_service.import_csv_data('underwriters', file_content)
        
        return jsonify({
            "success": True,
            "added": added,
            "updated": updated,
            "errors": errors
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/underwriters", methods=["POST"])
def create_underwriter():
    """Add a new underwriter"""
    try:
        data = request.get_json()
        
        regional_office = data.get('regionalOffice')
        name = data.get('name')
        
        if not all([regional_office, name]):
            return jsonify({"error": "Missing required fields"}), 400
        
        result, error = csv_service.add_underwriter(regional_office, name)
        
        if error:
            return jsonify({"error": error}), 409
        
        return jsonify(result), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/underwriters/<regional_office>/<name>", methods=["PUT"])
def update_underwriter(regional_office, name):
    """Update an existing underwriter"""
    try:
        data = request.get_json()
        
        new_regional_office = data.get('regionalOffice')
        new_name = data.get('name')
        
        result, error = csv_service.update_underwriter(
            regional_office, 
            name, 
            new_regional_office, 
            new_name
        )
        
        if error:
            return jsonify({"error": error}), 404
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/underwriters/<regional_office>/<name>", methods=["DELETE"])
def delete_underwriter(regional_office, name):
    """Delete an underwriter"""
    try:
        success, error = csv_service.delete_underwriter(regional_office, name)
        
        if error:
            return jsonify({"error": error}), 404
        
        return jsonify({"message": "Deleted successfully"}), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# GET ALL DATA
# ============================================================================

@csv_bp.route("/select-options", methods=["GET"])
def get_select_options():
    """Get all select options from CSV"""
    try:
        data = csv_service.read_select_options()
        return jsonify(data), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/select-options/<category>", methods=["GET"])
def get_select_options_by_category(category):
    """Get select options for a specific category"""
    try:
        data = csv_service.read_select_options_by_category(category)
        return jsonify(data), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/base-rates", methods=["GET"])
def get_base_rates():
    """Get all base rates from CSV"""
    try:
        data = csv_service.read_base_rates()
        return jsonify(data), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/country-rates", methods=["GET"])
def get_country_rates():
    """Get all country rates from CSV"""
    try:
        data = csv_service.read_country_rates()
        return jsonify(data), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/first-loss-rates", methods=["GET"])
def get_first_loss_rates():
    """Get all first loss rates from CSV"""
    try:
        data = csv_service.read_first_loss_rates()
        return jsonify(data), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# EXPORT CSV
# ============================================================================

@csv_bp.route("/export/select-options", methods=["GET"])
def export_select_options():
    """Export select options as CSV file"""
    try:
        # Read current data
        data = csv_service.read_select_options()
        
        # Convert to CSV string
        import pandas as pd
        df = pd.DataFrame(data)
        csv_string = df.to_csv(index=False)
        
        # Send as file
        return send_file(
            io.BytesIO(csv_string.encode()),
            mimetype='text/csv',
            as_attachment=True,
            download_name=f'select_options_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/export/base-rates", methods=["GET"])
def export_base_rates():
    """Export base rates as CSV file"""
    try:
        data = csv_service.read_base_rates()
        import pandas as pd
        df = pd.DataFrame(data)
        csv_string = df.to_csv(index=False)
        
        return send_file(
            io.BytesIO(csv_string.encode()),
            mimetype='text/csv',
            as_attachment=True,
            download_name=f'base_rates_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/export/country-rates", methods=["GET"])
def export_country_rates():
    """Export country rates as CSV file"""
    try:
        data = csv_service.read_country_rates()
        import pandas as pd
        df = pd.DataFrame(data)
        csv_string = df.to_csv(index=False)
        
        return send_file(
            io.BytesIO(csv_string.encode()),
            mimetype='text/csv',
            as_attachment=True,
            download_name=f'country_rates_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/export/first-loss-rates", methods=["GET"])
def export_first_loss_rates():
    """Export first loss rates as CSV file"""
    try:
        data = csv_service.read_first_loss_rates()
        import pandas as pd
        df = pd.DataFrame(data)
        csv_string = df.to_csv(index=False)
        
        return send_file(
            io.BytesIO(csv_string.encode()),
            mimetype='text/csv',
            as_attachment=True,
            download_name=f'first_loss_rates_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# IMPORT CSV
# ============================================================================

@csv_bp.route("/import/select-options", methods=["POST"])
def import_select_options():
    """Import select options from uploaded CSV"""
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({"error": "File must be a CSV"}), 400
        
        # Read file content
        file_content = file.read().decode('utf-8')
        
        # Import
        added, updated, errors = csv_service.import_csv_data('select_options', file_content)
        
        return jsonify({
            "success": True,
            "added": added,
            "updated": updated,
            "errors": errors
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/import/base-rates", methods=["POST"])
def import_base_rates():
    """Import base rates from uploaded CSV"""
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({"error": "File must be a CSV"}), 400
        
        file_content = file.read().decode('utf-8')
        added, updated, errors = csv_service.import_csv_data('base_rates', file_content)
        
        return jsonify({
            "success": True,
            "added": added,
            "updated": updated,
            "errors": errors
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/import/country-rates", methods=["POST"])
def import_country_rates():
    """Import country rates from uploaded CSV"""
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({"error": "File must be a CSV"}), 400
        
        file_content = file.read().decode('utf-8')
        added, updated, errors = csv_service.import_csv_data('country_rates', file_content)
        
        return jsonify({
            "success": True,
            "added": added,
            "updated": updated,
            "errors": errors
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/import/first-loss-rates", methods=["POST"])
def import_first_loss_rates():
    """Import first loss rates from uploaded CSV"""
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({"error": "File must be a CSV"}), 400
        
        file_content = file.read().decode('utf-8')
        added, updated, errors = csv_service.import_csv_data('first_loss_rates', file_content)
        
        return jsonify({
            "success": True,
            "added": added,
            "updated": updated,
            "errors": errors
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# CREATE (ADD NEW ENTRY)
# ============================================================================

@csv_bp.route("/select-options", methods=["POST"])
def create_select_option():
    """Add a new select option"""
    try:
        data = request.get_json()
        
        category = data.get('category')
        value = data.get('value')
        label = data.get('label')
        active = data.get('active', True)
        
        if not all([category, value, label]):
            return jsonify({"error": "Missing required fields"}), 400
        
        result, error = csv_service.add_select_option(category, value, label, active)
        
        if error:
            return jsonify({"error": error}), 409
        
        return jsonify(result), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/base-rates", methods=["POST"])
def create_base_rate():
    """Add a new base rate"""
    try:
        data = request.get_json()
        
        occ_sec = data.get('occupancy_security')
        policy = data.get('policy_wording')
        rate = data.get('base_rate')
        
        if not all([occ_sec, policy, rate is not None]):
            return jsonify({"error": "Missing required fields"}), 400
        
        # Convert to CSV format
        result, error = csv_service.add_base_rate(occ_sec, policy, float(rate))
        
        if error:
            return jsonify({"error": error}), 409
        
        return jsonify(result), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/country-rates", methods=["POST"])
def create_country_rate():
    """Add a new country rate"""
    try:
        data = request.get_json()
        
        country = data.get('country')
        rate = data.get('loading_factor')
        
        if not all([country, rate is not None]):
            return jsonify({"error": "Missing required fields"}), 400
        
        result, error = csv_service.add_country_rate(country, float(rate))
        
        if error:
            return jsonify({"error": error}), 409
        
        return jsonify(result), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/first-loss-rates", methods=["POST"])
def create_first_loss_rate():
    """Add a new first loss rate"""
    try:
        data = request.get_json()
        
        pct_insured = data.get('pct_insured')
        pct_rate = data.get('pct_base_rate')
        
        if not all([pct_insured is not None, pct_rate is not None]):
            return jsonify({"error": "Missing required fields"}), 400
        
        result, error = csv_service.add_first_loss_rate(float(pct_insured), float(pct_rate))
        
        if error:
            return jsonify({"error": error}), 409
        
        return jsonify(result), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# UPDATE (MODIFY EXISTING ENTRY)
# ============================================================================

@csv_bp.route("/select-options/<category>/<value>", methods=["PUT"])
def update_select_option(category, value):
    """Update an existing select option"""
    try:
        data = request.get_json()
        
        new_label = data.get('label')
        new_active = data.get('active')
        
        result, error = csv_service.update_select_option(category, value, new_label, new_active)
        
        if error:
            return jsonify({"error": error}), 404
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/base-rates/<path:occupancy_security>/<policy_wording>", methods=["PUT"])
def update_base_rate(occupancy_security, policy_wording):
    """Update an existing base rate"""
    try:
        data = request.get_json()
        new_rate = data.get('base_rate')
        
        if new_rate is None:
            return jsonify({"error": "Missing base_rate"}), 400
        
        result, error = csv_service.update_base_rate(
            occupancy_security, 
            policy_wording, 
            float(new_rate)
        )
        
        if error:
            return jsonify({"error": error}), 404
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/country-rates/<country>", methods=["PUT"])
def update_country_rate(country):
    """Update an existing country rate"""
    try:
        data = request.get_json()
        new_rate = data.get('loading_factor')
        
        if new_rate is None:
            return jsonify({"error": "Missing loading_factor"}), 400
        
        result, error = csv_service.update_country_rate(country, float(new_rate))
        
        if error:
            return jsonify({"error": error}), 404
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/first-loss-rates/<float:pct_insured>", methods=["PUT"])
def update_first_loss_rate(pct_insured):
    """Update an existing first loss rate"""
    try:
        data = request.get_json()
        new_rate = data.get('pct_base_rate')
        
        if new_rate is None:
            return jsonify({"error": "Missing pct_base_rate"}), 400
        
        result, error = csv_service.update_first_loss_rate(pct_insured, float(new_rate))
        
        if error:
            return jsonify({"error": error}), 404
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================================
# DELETE
# ============================================================================

@csv_bp.route("/select-options/<category>/<value>", methods=["DELETE"])
def delete_select_option(category, value):
    """Delete a select option"""
    try:
        success, error = csv_service.delete_select_option(category, value)
        
        if error:
            return jsonify({"error": error}), 404
        
        return jsonify({"message": "Deleted successfully"}), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/base-rates/<path:occupancy_security>/<policy_wording>", methods=["DELETE"])
def delete_base_rate(occupancy_security, policy_wording):
    """Delete a base rate"""
    try:
        success, error = csv_service.delete_base_rate(occupancy_security, policy_wording)
        
        if error:
            return jsonify({"error": error}), 404
        
        return jsonify({"message": "Deleted successfully"}), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/country-rates/<country>", methods=["DELETE"])
def delete_country_rate(country):
    """Delete a country rate"""
    try:
        success, error = csv_service.delete_country_rate(country)
        
        if error:
            return jsonify({"error": error}), 404
        
        return jsonify({"message": "Deleted successfully"}), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@csv_bp.route("/first-loss-rates/<float:pct_insured>", methods=["DELETE"])
def delete_first_loss_rate(pct_insured):
    """Delete a first loss rate"""
    try:
        success, error = csv_service.delete_first_loss_rate(pct_insured)
        
        if error:
            return jsonify({"error": error}), 404
        
        return jsonify({"message": "Deleted successfully"}), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500