# app/services/premium_calculator.py - Updated to use CSV files
import pandas as pd
import numpy as np
import requests
from datetime import datetime, timedelta, timezone
from pathlib import Path

# === CSV File Paths ===
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

BASE_RATE_CSV = DATA_DIR / "base_rates.csv"
COUNTRY_CSV = DATA_DIR / "country_rates.csv"
FIRST_LOSS_CSV = DATA_DIR / "first_loss_rates.csv"

# === Cache Setup (1-hour expiry) ===
_exchange_rate_cache = {}
_CACHE_DURATION = timedelta(hours=1)
API_KEY = "13d3e609433e93367721fbbc"

# Lazy loading of CSV data
_rates_df = None
_country_df = None
_first_loss_df = None

def get_rates_df():
    global _rates_df
    if _rates_df is None:
        _rates_df = pd.read_csv(BASE_RATE_CSV)
    return _rates_df

def get_country_df():
    global _country_df
    if _country_df is None:
        _country_df = pd.read_csv(COUNTRY_CSV)
    return _country_df

def get_first_loss_df():
    global _first_loss_df
    if _first_loss_df is None:
        _first_loss_df = pd.read_csv(FIRST_LOSS_CSV)
    return _first_loss_df


# === Force reload CSVs (useful after admin updates) ===
def reload_csv_data():
    """Force reload all CSV files from disk"""
    global _rates_df, _country_df, _first_loss_df
    _rates_df = None
    _country_df = None
    _first_loss_df = None


# === Base Rate Lookup ===
def get_base_rate(occupancy: str, security: str, policy_wording: str):
    """Look up base rate from CSV"""
    rates_df = get_rates_df()
    
    if not all(isinstance(x, str) for x in [occupancy, security, policy_wording]):
        raise ValueError("Expected strings for occupancy, security, and policy wording.")

    occ_sec = f"{occupancy}-{security}".lower().strip()
    policy_wording_clean = policy_wording.lower().strip()

    match = rates_df[
        (rates_df["OCCUPANCY_SECURITY"].str.lower().str.strip() == occ_sec)
        & (rates_df["POLICY_WORDING"].str.lower().str.strip() == policy_wording_clean)
    ]

    if not match.empty:
        rate = float(match["BASE_RATE"].iloc[0])
        print(f"[CSV] Base rate: {occ_sec} + {policy_wording_clean} = {rate}")
        return rate
    
    print(f"[ERROR] No base rate found for {occ_sec} + {policy_wording_clean}")
    return None


# === Country Loading Lookup ===
def get_country_loading(country_name: str):
    """Look up country loading from CSV"""
    country_df = get_country_df()
    
    if not isinstance(country_name, str) or not country_name.strip():
        return None

    country_clean = country_name.strip().lower()
    match = country_df[country_df["COUNTRY"].str.lower().str.strip() == country_clean]

    if not match.empty:
        loading = float(match["BASE_RATE"].iloc[0])
        print(f"[CSV] Country loading: {country_name} = {loading}")
        return loading
    
    print(f"[CSV] Country loading: {country_name} not found, using default = 1.0")
    return 1.0


# === First Loss Rate Lookup ===
def get_first_loss_base_rate(pct_insured: float):
    """Look up first loss rate from CSV"""
    if pct_insured <= 0:
        return None
    
    first_loss_df = get_first_loss_df()
    
    values = first_loss_df["PCT_TOTAL_INSURED_VALUE"].values
    pct_insured = np.clip(pct_insured, values.min(), values.max())

    # Exact match
    exact = first_loss_df[first_loss_df["PCT_TOTAL_INSURED_VALUE"] == pct_insured]
    if not exact.empty:
        rate = float(exact["PCT_BASE_RATE"].iloc[0])
        print(f"[CSV] First loss exact: {pct_insured} → {rate}")
        return rate

    # Closest match
    idx = (np.abs(values - pct_insured)).argmin()
    closest_value = values[idx]
    rate = float(
        first_loss_df.loc[
            first_loss_df["PCT_TOTAL_INSURED_VALUE"] == closest_value,
            "PCT_BASE_RATE"
        ].iloc[0]
    )
    print(f"[CSV] First loss closest: {pct_insured} → {closest_value} → {rate}")
    return rate


# === Exchange Rate Fetcher ===
def get_exchange_rate(target_currency: str) -> float:
    """
    Fetch live exchange rate from USD → target_currency using ExchangeRate-API.
    Cached for 1 hour to reduce API calls.
    """
    target_currency = (target_currency or "USD").upper()

    if target_currency == "USD":
        return 1.0

    now = datetime.now(timezone.utc)
    cached = _exchange_rate_cache.get(target_currency)
    if cached and now - cached["timestamp"] < _CACHE_DURATION:
        print(f"[CACHE] Using cached exchange rate for {target_currency}: {cached['rate']}")
        return cached["rate"]

    url = f"https://v6.exchangerate-api.com/v6/{API_KEY}/latest/USD"

    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        data = response.json()

        if data.get("result") != "success":
            raise ValueError(f"API returned error: {data.get('error-type')}")

        rates = data.get("conversion_rates", {})
        rate = rates.get(target_currency)

        if rate is None:
            print(f"[WARN] No rate found for {target_currency}")
            return 1.0

        rate = float(rate)
        _exchange_rate_cache[target_currency] = {"rate": rate, "timestamp": now}
        print(f"[API] Fetched exchange rate for {target_currency}: {rate}")
        return rate

    except Exception as e:
        print(f"[WARN] ExchangeRate-API failed for {target_currency}: {e}")
        return 1.0


# === Construction Discount Matrix ===
CD_MATRIX = [
    {"construction": "no", "duration": None, "completion": None, "location": None, "cd": 0.0},
    {"construction": "yes", "duration": "<18", "completion": None, "location": None, "cd": 0.0},
    {"construction": "yes", "duration": ">=18", "completion": ">50", "location": "urban", "cd": 12.5},
    {"construction": "yes", "duration": ">=18", "completion": "<50", "location": "urban", "cd": 18.75},
    {"construction": "yes", "duration": ">=18", "completion": ">50", "location": "rural", "cd": 18.75},
    {"construction": "yes", "duration": ">=18", "completion": "<50", "location": "rural", "cd": 25.0},
]


def calculate_cd(construction_risk, duration, level_of_completion, project_location):
    """Determine construction discount (CD) based on matrix rules."""
    construction_risk = (construction_risk or "").lower()
    project_location = (project_location or "").lower()

    try:
        duration = float(duration or 0)
    except ValueError:
        duration = 0.0

    try:
        completion = float(level_of_completion or 0)
    except ValueError:
        completion = 0.0

    for item in CD_MATRIX:
        if item["construction"] == "no" and construction_risk == "no":
            return item["cd"]

        if item["construction"] == "yes" and construction_risk == "yes":
            if item["duration"] == "<18" and duration < 18:
                return item["cd"]
            elif item["duration"] == ">=18" and duration >= 18:
                if item["completion"] == ">50" and completion > 50 and project_location == item["location"]:
                    return item["cd"]
                elif item["completion"] == "<50" and completion < 50 and project_location == item["location"]:
                    return item["cd"]

    return 0.0


# === Terrorism Rate ===
def get_terrorism_rate(occupancy: str, security: str, terrorism_limit: float):
    """Look up terrorism rate (T3L policy)"""
    if terrorism_limit <= 0:
        return None

    rates_df = get_rates_df()
    occ_sec = f"{occupancy}-{security}".lower().strip()

    match = rates_df[
        (rates_df["OCCUPANCY_SECURITY"].str.lower().str.strip() == occ_sec)
        & (rates_df["POLICY_WORDING"].str.lower().str.strip() == "t3l")
    ]

    if not match.empty:
        rate = float(match["BASE_RATE"].iloc[0])
        print(f"[CSV] Terrorism rate: {occ_sec} + T3L = {rate}")
        return rate

    return None


# === Deductible Discount ===
def get_deductible_discount(sum_insured: float, deductible: float) -> float:
    """Returns the discount percentage based on Sum Insured and Deductible."""
    DISCOUNT_TABLE = [
        {"sum_insured_max": 1_000_000, "deductible_min": 10_000, "discount": 0},
        {"sum_insured_max": 1_000_000, "deductible_min": 12_500, "discount": 0.05},
        {"sum_insured_max": 1_000_000, "deductible_min": 15_000, "discount": 0.1},
        {"sum_insured_max": 1_000_000, "deductible_min": 17_500, "discount": 0.15},
        {"sum_insured_max": 1_000_000, "deductible_min": 20_000, "discount": 0.20},
        {"sum_insured_max": float("inf"), "deductible_min": 20_000, "discount": 0},
        {"sum_insured_max": float("inf"), "deductible_min": 25_000, "discount": 0.05},
        {"sum_insured_max": float("inf"), "deductible_min": 40_000, "discount": 0.10},
        {"sum_insured_max": float("inf"), "deductible_min": 50_000, "discount": 0.15},
        {"sum_insured_max": float("inf"), "deductible_min": 100_000, "discount": 0.20},
    ]

    if sum_insured <= 1_000_000:
        group = [row for row in DISCOUNT_TABLE if row["sum_insured_max"] == 1_000_000]
    else:
        group = [row for row in DISCOUNT_TABLE if row["sum_insured_max"] == float("inf")]

    group = sorted(group, key=lambda x: x["deductible_min"])

    discount = 0
    for row in group:
        if deductible >= row["deductible_min"]:
            discount = row["discount"]
        else:
            break

    return float(discount)


# === Premium Calculator ===
def calculate_premium(data: dict) -> dict:
    """Calculate premiums, CD adjustment, and ARC liability based on input data."""
    
    # Force reload CSVs to get latest data
    reload_csv_data()
    
    print("\n" + "="*80)
    print("📢 PREMIUM CALCULATION STARTED")
    print("="*80)

    def extract_value(field):
        """Extract value from either string or {value, label} dict."""
        val = data.get(field, "")
        if isinstance(val, dict):
            return val.get("value", "")
        return val

    # --- Core Inputs ---
    print("\n📋 STEP 1: INPUT EXTRACTION")
    print("-" * 80)
    
    prop_damage_limit = float(data.get("propDamageLimit") or 0)
    bus_int_limit = float(data.get("businessintLimit") or 0)
    arc_share = float(data.get("arcShare") or 0)
    loss_limit = float(data.get("lossLimit") or 0)
    terrorism_limit = float(data.get("terrorismLimit") or 0)
    base_currency = extract_value("currency")
    deductible = float(data.get("pdDeductible") or 0)

    arc_share = arc_share / 100
    
    occupancy = extract_value("occupancy")
    security = extract_value("security")
    policy_wording = extract_value("policyWording")
    construction_risk = extract_value("constructionRisk") or "no"
    duration = float(data.get("duration") or 0)
    level_of_completion = float(data.get("levelOfCompletion") or 0)
    project_location = extract_value("projectLocation") or ""
    country = extract_value("country") or "Global"

    EXPENSE_LOADING = 0.075

    # --- Lookups (Using CSV functions) ---
    print("\n📊 STEP 2: RATE LOOKUPS (FROM CSV)")
    print("-" * 80)
    
    base_rate = get_base_rate(occupancy, security, policy_wording)
    if base_rate is None:
        raise ValueError(f"No base rate found for {occupancy}-{security} ({policy_wording})")

    country_loading = get_country_loading(country) or 1.0
    construction_discount = calculate_cd(construction_risk, duration, level_of_completion, project_location)

    # --- TSI Calculation ---
    tsi_hundred_pct = prop_damage_limit + bus_int_limit + terrorism_limit

    # --- Apply CD and Country Loading ---
    discount_factor = 1 - (construction_discount / 100)
    base_rate_inc_cl_cd = base_rate * discount_factor * country_loading

    # --- First-Loss Logic ---
    first_loss_pct = (loss_limit / tsi_hundred_pct) * 100 if tsi_hundred_pct > 0 else 0
    pct_insured = first_loss_pct
    
    if first_loss_pct >= 99.0:
        pct_base_rate = 1.0
        first_loss_mode = False
    else:
        pct_base_rate_from_csv = get_first_loss_base_rate(pct_insured)
        first_loss_mode = pct_base_rate_from_csv is not None
        
        if first_loss_mode and pct_base_rate_from_csv:
            pct_base_rate = pct_base_rate_from_csv / 100
        else:
            pct_base_rate = 1.0

    # --- Net Rate ---
    net_rate = base_rate_inc_cl_cd * pct_base_rate

    # --- Terrorism Rate ---
    terrorism_rate = get_terrorism_rate(occupancy, security, terrorism_limit)

    # --- Exchange Rate ---
    exchange_rate = get_exchange_rate(base_currency)
    tsi_usd = tsi_hundred_pct / exchange_rate
    deductible_usd = deductible / exchange_rate

    # --- Deductible Discount ---
    discount = get_deductible_discount(tsi_usd, deductible_usd)

    # --- Premium Calculations ---
    net_premium = tsi_hundred_pct * net_rate
    gross_premium_pd_bi = net_premium * (1 + EXPENSE_LOADING)
    terrorism_premium = (terrorism_limit * terrorism_rate) if terrorism_rate else 0.0
    gross_premium = gross_premium_pd_bi + terrorism_premium
    gross_rate_pd_bi = gross_premium_pd_bi / loss_limit if loss_limit else 0
    final_premium = gross_premium * (1 - discount)
    arc_premium =   (arc_share  * final_premium ) / 100

    # --- ARC Liability ---
    arc_liability_lcu = loss_limit * arc_share
    arc_liability_usd = arc_liability_lcu / exchange_rate

    print("\n" + "="*80)
    print("✅ PREMIUM CALCULATION COMPLETED")
    print("="*80 + "\n")

    # --- Output ---
    return {
        "total_sum_insured": tsi_hundred_pct,
        "final_rate_percent": base_rate_inc_cl_cd * 100,
        "gross_premium_pd_bi": gross_premium_pd_bi,
        "gross_premium": gross_premium,
        "net_premium": net_premium,
        "final_premium": final_premium,
        "terrorism_premium": terrorism_premium,
        "arc_premium": arc_premium,
        "arc_liability_usd": arc_liability_usd,
        "arc_liability_lcu": arc_liability_lcu,
        "tsi_usd": tsi_usd,
        "rate_components": {
            "base_rate": base_rate,
            "construction_discount": construction_discount,
            "country_loading": country_loading,
            "base_rate_inc_cl_cd": base_rate_inc_cl_cd,
            "occupancy": occupancy,
            "security": security,
            "policy_wording": policy_wording,
            "country": country,
            "first_loss_mode": first_loss_mode,
            "pct_insured": pct_insured,
            "pct_base_rate": pct_base_rate,
            "net_rate": net_rate,
            "gross_rate_pd_bi": gross_rate_pd_bi,
            "terrorism_rate": terrorism_rate,
            "deductible_discount": discount,
            "discount_factor": discount_factor,
        },
    }