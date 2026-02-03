# app/services/csv_service.py
"""
Service for reading and writing CSV files.
CSV files are the source of truth for all configuration data.
"""

import pandas as pd
import os
import threading
from pathlib import Path

# Thread lock for file operations
_file_lock = threading.Lock()

# Define base directory for CSV files
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

# Ensure data directory exists
DATA_DIR.mkdir(exist_ok=True)

# CSV file paths
CSV_FILES = {
    'select_options': DATA_DIR / 'select_options.csv',
    'base_rates': DATA_DIR / 'base_rates.csv',
    'country_rates': DATA_DIR / 'country_rates.csv',
    'first_loss_rates': DATA_DIR / 'first_loss_rates.csv',
    'underwriters': DATA_DIR / 'underwriters.csv'  # NEW - uses existing file
}


def ensure_csv_files_exist():
    """Create default CSV files if they don't exist"""
    
    # Default select options
    if not CSV_FILES['select_options'].exists():
        default_options = pd.DataFrame({
            'category': ['regionalOffice', 'occupancy', 'security', 'currency'],
            'value': ['arcsa', 'airports', 'high-security', 'USD'],
            'label': ['ARCSA', 'Airports', 'High Security', 'USD'],
            'active': [True, True, True, True]
        })
        default_options.to_csv(CSV_FILES['select_options'], index=False)
    
    # Default base rates
    if not CSV_FILES['base_rates'].exists():
        default_rates = pd.DataFrame({
            'OCCUPANCY_SECURITY': ['airports-high-security'],
            'POLICY_WORDING': ['LMA 3030'],
            'BASE_RATE': [0.05]
        })
        default_rates.to_csv(CSV_FILES['base_rates'], index=False)
    
    # Default country rates
    if not CSV_FILES['country_rates'].exists():
        default_countries = pd.DataFrame({
            'COUNTRY': ['Kenya', 'Nigeria'],
            'BASE_RATE': [1.2, 1.5]
        })
        default_countries.to_csv(CSV_FILES['country_rates'], index=False)
    
    # Default first loss rates
    if not CSV_FILES['first_loss_rates'].exists():
        default_first_loss = pd.DataFrame({
            'PCT_TOTAL_INSURED_VALUE': [10.0, 20.0, 50.0, 100.0],
            'PCT_BASE_RATE': [150.0, 125.0, 100.0, 100.0]
        })
        default_first_loss.to_csv(CSV_FILES['first_loss_rates'], index=False)
    
    # Default underwriters (if file doesn't exist)
    if not CSV_FILES['underwriters'].exists():
        default_underwriters = pd.DataFrame({
            'regionalOffice': ['arcsa', 'nairobi', 'cairo'],
            'Name': ['TENNICK Andy', 'NYANDWI Phocas', 'SAKR Gamal']
        })
        default_underwriters.to_csv(CSV_FILES['underwriters'], index=False)


# Initialize CSV files on module load
ensure_csv_files_exist()


# ============================================================================
# READ OPERATIONS
# ============================================================================

def read_select_options():
    """Read all select options from CSV"""
    with _file_lock:
        try:
            df = pd.read_csv(CSV_FILES['select_options'])
            # Convert active column to boolean
            df['active'] = df['active'].astype(str).str.lower().isin(['true', '1', 'yes'])
            return df.to_dict('records')
        except Exception as e:
            print(f"Error reading select_options.csv: {e}")
            return []


def read_select_options_by_category(category):
    """Read select options for a specific category"""
    with _file_lock:
        try:
            df = pd.read_csv(CSV_FILES['select_options'])
            df['active'] = df['active'].astype(str).str.lower().isin(['true', '1', 'yes'])
            filtered = df[(df['category'] == category) & (df['active'] == True)]
            return [{'value': row['value'], 'label': row['label']} 
                    for _, row in filtered.iterrows()]
        except Exception as e:
            print(f"Error reading select options for category {category}: {e}")
            return []


def read_base_rates():
    """Read all base rates from CSV"""
    with _file_lock:
        try:
            df = pd.read_csv(CSV_FILES['base_rates'])
            return df.to_dict('records')
        except Exception as e:
            print(f"Error reading base_rates.csv: {e}")
            return []


def read_country_rates():
    """Read all country rates from CSV"""
    with _file_lock:
        try:
            df = pd.read_csv(CSV_FILES['country_rates'])
            return df.to_dict('records')
        except Exception as e:
            print(f"Error reading country_rates.csv: {e}")
            return []


def read_first_loss_rates():
    """Read all first loss rates from CSV"""
    with _file_lock:
        try:
            df = pd.read_csv(CSV_FILES['first_loss_rates'])
            return df.to_dict('records')
        except Exception as e:
            print(f"Error reading first_loss_rates.csv: {e}")
            return []


def read_underwriters():
    """Read all underwriters from CSV"""
    with _file_lock:
        try:
            df = pd.read_csv(CSV_FILES['underwriters'])
            # Normalize regionalOffice to lowercase for consistency
            df['regionalOffice'] = df['regionalOffice'].str.lower().str.strip()
            return df.to_dict('records')
        except Exception as e:
            print(f"Error reading underwriters.csv: {e}")
            return []


def read_underwriters_by_region(regional_office):
    """Read underwriters for a specific regional office"""
    with _file_lock:
        try:
            df = pd.read_csv(CSV_FILES['underwriters'])
            df['regionalOffice'] = df['regionalOffice'].str.lower().str.strip()
            regional_office_clean = regional_office.lower().strip()
            
            filtered = df[df['regionalOffice'] == regional_office_clean]
            return [{'value': row['Name'], 'label': row['Name']} 
                    for _, row in filtered.iterrows()]
        except Exception as e:
            print(f"Error reading underwriters for region {regional_office}: {e}")
            return []


# ============================================================================
# WRITE OPERATIONS
# ============================================================================

def write_select_options(data):
    """Write select options to CSV (replaces entire file)"""
    with _file_lock:
        try:
            df = pd.DataFrame(data)
            df.to_csv(CSV_FILES['select_options'], index=False)
            return True
        except Exception as e:
            print(f"Error writing select_options.csv: {e}")
            return False


def write_base_rates(data):
    """Write base rates to CSV (replaces entire file)"""
    with _file_lock:
        try:
            df = pd.DataFrame(data)
            df.to_csv(CSV_FILES['base_rates'], index=False)
            return True
        except Exception as e:
            print(f"Error writing base_rates.csv: {e}")
            return False


def write_country_rates(data):
    """Write country rates to CSV (replaces entire file)"""
    with _file_lock:
        try:
            df = pd.DataFrame(data)
            df.to_csv(CSV_FILES['country_rates'], index=False)
            return True
        except Exception as e:
            print(f"Error writing country_rates.csv: {e}")
            return False


def write_first_loss_rates(data):
    """Write first loss rates to CSV (replaces entire file)"""
    with _file_lock:
        try:
            df = pd.DataFrame(data)
            df.to_csv(CSV_FILES['first_loss_rates'], index=False)
            return True
        except Exception as e:
            print(f"Error writing first_loss_rates.csv: {e}")
            return False


def write_underwriters(data):
    """Write underwriters to CSV (replaces entire file)"""
    with _file_lock:
        try:
            df = pd.DataFrame(data)
            df.to_csv(CSV_FILES['underwriters'], index=False)
            return True
        except Exception as e:
            print(f"Error writing underwriters.csv: {e}")
            return False


# ============================================================================
# CRUD OPERATIONS FOR UNDERWRITERS
# ============================================================================

def add_underwriter(regional_office, name):
    """Add a new underwriter"""
    data = read_underwriters()
    
    # Check for duplicates
    regional_office_clean = regional_office.lower().strip()
    name_clean = name.strip()
    
    for item in data:
        if (item['regionalOffice'].lower() == regional_office_clean and 
            item['Name'].strip() == name_clean):
            return None, "Underwriter already exists in this region"
    
    # Add new underwriter
    data.append({
        'regionalOffice': regional_office_clean,
        'Name': name_clean
    })
    
    if write_underwriters(data):
        return data[-1], None
    return None, "Failed to write to CSV"


def update_underwriter(old_regional_office, old_name, new_regional_office=None, new_name=None):
    """Update an existing underwriter"""
    data = read_underwriters()
    updated = False
    
    old_regional_office_clean = old_regional_office.lower().strip()
    old_name_clean = old_name.strip()
    
    for item in data:
        if (item['regionalOffice'].lower() == old_regional_office_clean and 
            item['Name'].strip() == old_name_clean):
            if new_regional_office is not None:
                item['regionalOffice'] = new_regional_office.lower().strip()
            if new_name is not None:
                item['Name'] = new_name.strip()
            updated = True
            break
    
    if not updated:
        return None, "Underwriter not found"
    
    if write_underwriters(data):
        return item, None
    return None, "Failed to write to CSV"


def delete_underwriter(regional_office, name):
    """Delete an underwriter"""
    data = read_underwriters()
    original_length = len(data)
    
    regional_office_clean = regional_office.lower().strip()
    name_clean = name.strip()
    
    data = [item for item in data 
            if not (item['regionalOffice'].lower() == regional_office_clean and 
                   item['Name'].strip() == name_clean)]
    
    if len(data) == original_length:
        return False, "Underwriter not found"
    
    if write_underwriters(data):
        return True, None
    return False, "Failed to write to CSV"


# ============================================================================
# EXISTING CRUD OPERATIONS (keep all the rest of the file as is)
# ============================================================================

def add_select_option(category, value, label, active=True):
    """Add a new select option"""
    data = read_select_options()
    
    # Check for duplicates
    for item in data:
        if item['category'] == category and item['value'] == value:
            return None, "Option with this category and value already exists"
    
    # Add new option
    data.append({
        'category': category,
        'value': value,
        'label': label,
        'active': active
    })
    
    if write_select_options(data):
        return data[-1], None
    return None, "Failed to write to CSV"


def update_select_option(category, value, new_label=None, new_active=None):
    """Update an existing select option"""
    data = read_select_options()
    updated = False
    
    for item in data:
        if item['category'] == category and item['value'] == value:
            if new_label is not None:
                item['label'] = new_label
            if new_active is not None:
                item['active'] = new_active
            updated = True
            break
    
    if not updated:
        return None, "Option not found"
    
    if write_select_options(data):
        return item, None
    return None, "Failed to write to CSV"


def delete_select_option(category, value):
    """Delete a select option"""
    data = read_select_options()
    original_length = len(data)
    
    data = [item for item in data 
            if not (item['category'] == category and item['value'] == value)]
    
    if len(data) == original_length:
        return False, "Option not found"
    
    if write_select_options(data):
        return True, None
    return False, "Failed to write to CSV"


def add_base_rate(occupancy_security, policy_wording, base_rate):
    """Add a new base rate"""
    data = read_base_rates()
    
    # Check for duplicates
    for item in data:
        if (item['OCCUPANCY_SECURITY'] == occupancy_security and 
            item['POLICY_WORDING'] == policy_wording):
            return None, "Rate with this combination already exists"
    
    data.append({
        'OCCUPANCY_SECURITY': occupancy_security,
        'POLICY_WORDING': policy_wording,
        'BASE_RATE': base_rate
    })
    
    if write_base_rates(data):
        return data[-1], None
    return None, "Failed to write to CSV"


def update_base_rate(occupancy_security, policy_wording, new_base_rate):
    """Update an existing base rate"""
    data = read_base_rates()
    updated = False
    
    for item in data:
        if (item['OCCUPANCY_SECURITY'] == occupancy_security and 
            item['POLICY_WORDING'] == policy_wording):
            item['BASE_RATE'] = new_base_rate
            updated = True
            break
    
    if not updated:
        return None, "Rate not found"
    
    if write_base_rates(data):
        return item, None
    return None, "Failed to write to CSV"


def delete_base_rate(occupancy_security, policy_wording):
    """Delete a base rate"""
    data = read_base_rates()
    original_length = len(data)
    
    data = [item for item in data 
            if not (item['OCCUPANCY_SECURITY'] == occupancy_security and 
                   item['POLICY_WORDING'] == policy_wording)]
    
    if len(data) == original_length:
        return False, "Rate not found"
    
    if write_base_rates(data):
        return True, None
    return False, "Failed to write to CSV"


def add_country_rate(country, base_rate):
    """Add a new country rate"""
    data = read_country_rates()
    
    # Check for duplicates
    for item in data:
        if item['COUNTRY'] == country:
            return None, "Country already exists"
    
    data.append({
        'COUNTRY': country,
        'BASE_RATE': base_rate
    })
    
    if write_country_rates(data):
        return data[-1], None
    return None, "Failed to write to CSV"


def update_country_rate(country, new_base_rate):
    """Update an existing country rate"""
    data = read_country_rates()
    updated = False
    
    for item in data:
        if item['COUNTRY'] == country:
            item['BASE_RATE'] = new_base_rate
            updated = True
            break
    
    if not updated:
        return None, "Country not found"
    
    if write_country_rates(data):
        return item, None
    return None, "Failed to write to CSV"


def delete_country_rate(country):
    """Delete a country rate"""
    data = read_country_rates()
    original_length = len(data)
    
    data = [item for item in data if item['COUNTRY'] != country]
    
    if len(data) == original_length:
        return False, "Country not found"
    
    if write_country_rates(data):
        return True, None
    return False, "Failed to write to CSV"


def add_first_loss_rate(pct_insured, pct_base_rate):
    """Add a new first loss rate"""
    data = read_first_loss_rates()
    
    # Check for duplicates
    for item in data:
        if float(item['PCT_TOTAL_INSURED_VALUE']) == float(pct_insured):
            return None, "Entry with this percentage already exists"
    
    data.append({
        'PCT_TOTAL_INSURED_VALUE': pct_insured,
        'PCT_BASE_RATE': pct_base_rate
    })
    
    # Sort by PCT_TOTAL_INSURED_VALUE
    data = sorted(data, key=lambda x: float(x['PCT_TOTAL_INSURED_VALUE']))
    
    if write_first_loss_rates(data):
        return data[-1], None
    return None, "Failed to write to CSV"


def update_first_loss_rate(pct_insured, new_pct_base_rate):
    """Update an existing first loss rate"""
    data = read_first_loss_rates()
    updated = False
    
    for item in data:
        if float(item['PCT_TOTAL_INSURED_VALUE']) == float(pct_insured):
            item['PCT_BASE_RATE'] = new_pct_base_rate
            updated = True
            break
    
    if not updated:
        return None, "Entry not found"
    
    if write_first_loss_rates(data):
        return item, None
    return None, "Failed to write to CSV"


def delete_first_loss_rate(pct_insured):
    """Delete a first loss rate"""
    data = read_first_loss_rates()
    original_length = len(data)
    
    data = [item for item in data 
            if float(item['PCT_TOTAL_INSURED_VALUE']) != float(pct_insured)]
    
    if len(data) == original_length:
        return False, "Entry not found"
    
    if write_first_loss_rates(data):
        return True, None
    return False, "Failed to write to CSV"


# ============================================================================
# BULK IMPORT
# ============================================================================

def import_csv_data(csv_type, file_content):
    """
    Import data from uploaded CSV file
    Returns: (added_count, updated_count, errors_list)
    """
    try:
        # Read CSV from string content
        import io
        df = pd.read_csv(io.StringIO(file_content))
        
        added = 0
        updated = 0
        errors = []
        
        if csv_type == 'select_options':
            current_data = read_select_options()
            current_dict = {(item['category'], item['value']): item for item in current_data}
            
            for _, row in df.iterrows():
                try:
                    key = (row['category'], row['value'])
                    if key in current_dict:
                        # Update existing
                        current_dict[key]['label'] = row['label']
                        current_dict[key]['active'] = str(row.get('active', True)).lower() in ['true', '1', 'yes']
                        updated += 1
                    else:
                        # Add new
                        current_data.append({
                            'category': row['category'],
                            'value': row['value'],
                            'label': row['label'],
                            'active': str(row.get('active', True)).lower() in ['true', '1', 'yes']
                        })
                        added += 1
                except Exception as e:
                    errors.append(f"Row error: {str(e)}")
            
            write_select_options(current_data)
        
        elif csv_type == 'base_rates':
            current_data = read_base_rates()
            current_dict = {(item['OCCUPANCY_SECURITY'], item['POLICY_WORDING']): item 
                          for item in current_data}
            
            for _, row in df.iterrows():
                try:
                    key = (row['OCCUPANCY_SECURITY'], row['POLICY_WORDING'])
                    if key in current_dict:
                        current_dict[key]['BASE_RATE'] = float(row['BASE_RATE'])
                        updated += 1
                    else:
                        current_data.append({
                            'OCCUPANCY_SECURITY': row['OCCUPANCY_SECURITY'],
                            'POLICY_WORDING': row['POLICY_WORDING'],
                            'BASE_RATE': float(row['BASE_RATE'])
                        })
                        added += 1
                except Exception as e:
                    errors.append(f"Row error: {str(e)}")
            
            write_base_rates(current_data)
        
        elif csv_type == 'country_rates':
            current_data = read_country_rates()
            current_dict = {item['COUNTRY']: item for item in current_data}
            
            for _, row in df.iterrows():
                try:
                    country = row['COUNTRY']
                    if country in current_dict:
                        current_dict[country]['BASE_RATE'] = float(row['BASE_RATE'])
                        updated += 1
                    else:
                        current_data.append({
                            'COUNTRY': country,
                            'BASE_RATE': float(row['BASE_RATE'])
                        })
                        added += 1
                except Exception as e:
                    errors.append(f"Row error: {str(e)}")
            
            write_country_rates(current_data)
        
        elif csv_type == 'first_loss_rates':
            current_data = read_first_loss_rates()
            current_dict = {float(item['PCT_TOTAL_INSURED_VALUE']): item 
                          for item in current_data}
            
            for _, row in df.iterrows():
                try:
                    pct_insured = float(row['PCT_TOTAL_INSURED_VALUE'])
                    if pct_insured in current_dict:
                        current_dict[pct_insured]['PCT_BASE_RATE'] = float(row['PCT_BASE_RATE'])
                        updated += 1
                    else:
                        current_data.append({
                            'PCT_TOTAL_INSURED_VALUE': pct_insured,
                            'PCT_BASE_RATE': float(row['PCT_BASE_RATE'])
                        })
                        added += 1
                except Exception as e:
                    errors.append(f"Row error: {str(e)}")
            
            # Sort and write
            current_data = sorted(current_data, 
                                key=lambda x: float(x['PCT_TOTAL_INSURED_VALUE']))
            write_first_loss_rates(current_data)
        
        elif csv_type == 'underwriters':
            current_data = read_underwriters()
            current_dict = {(item['regionalOffice'].lower(), item['Name'].strip()): item 
                          for item in current_data}
            
            for _, row in df.iterrows():
                try:
                    regional_office = row['regionalOffice'].lower().strip()
                    name = row['Name'].strip()
                    key = (regional_office, name)
                    
                    if key in current_dict:
                        # Already exists, count as updated
                        updated += 1
                    else:
                        current_data.append({
                            'regionalOffice': regional_office,
                            'Name': name
                        })
                        added += 1
                except Exception as e:
                    errors.append(f"Row error: {str(e)}")
            
            write_underwriters(current_data)
        
        return added, updated, errors
    
    except Exception as e:
        return 0, 0, [f"Import failed: {str(e)}"]