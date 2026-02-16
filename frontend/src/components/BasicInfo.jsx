import React, { useState, useEffect } from "react";
import AsyncSelect from "react-select/async";
import Select from "react-select";
import axios from "axios";
import API_BASE_URL from '../config/api';  // ✅ Import API config
import { 
  getOccupancyOptions,
  getSecurityOptions,
  getUwStatusOptions,
  getCurrencyOptions,
  getUnderwritersByRegion,
  onCacheInvalidated,
  refreshSelectOptions
} from "../utils/selectOptions";
import { useComprehensiveReferralValidation } from "../hooks/useComprehensiveReferralValidation";


const BasicInfo = ({ setCurrentView, quoteData, setQuoteData, currentUser }) => {
  const [errors, setErrors] = useState({});
  const [searchValue, setSearchValue] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Dynamic select options state
  const [occupancyOptions, setOccupancyOptions] = useState([]);
  const [securityOptions, setSecurityOptions] = useState([]);
  const [uwStatusOptions, setUwStatusOptions] = useState([]);
  const [currencyOptions, setCurrencyOptions] = useState([]);
  const [underwriterOptions, setUnderwriterOptions] = useState([]);
  
  const [loadingOptions, setLoadingOptions] = useState(true);
  useComprehensiveReferralValidation(quoteData);

  // Load select options on mount
  const loadAllOptions = async (forceRefresh = false) => {
    setLoadingOptions(true);
    try {
      const [occupancy, security, uwStatus, currency] = await Promise.all([
        getOccupancyOptions(forceRefresh),
        getSecurityOptions(forceRefresh),
        getUwStatusOptions(forceRefresh),
        getCurrencyOptions(forceRefresh)
      ]);
      
      setOccupancyOptions(occupancy);
      setSecurityOptions(security);
      setUwStatusOptions(uwStatus);
      setCurrencyOptions(currency);
      
      // Load underwriters for current user's region
      if (currentUser?.regionalOffice) {
        const underwriters = await getUnderwritersByRegion(currentUser.regionalOffice, forceRefresh);
        setUnderwriterOptions(underwriters);
      }
    } catch (error) {
      console.error('Error loading select options:', error);
    } finally {
      setLoadingOptions(false);
    }

    if (currentUser?.regionalOffice) {
  const underwriters = await getUnderwritersByRegion(
    currentUser.regionalOffice,
    forceRefresh
  );

  console.log("🧪 Underwriters raw response:", underwriters);
  setUnderwriterOptions(underwriters);
}

  };

  useEffect(() => {
    loadAllOptions();

    // Listen for cache invalidation events
    const unsubscribe = onCacheInvalidated(() => {
      console.log('🔔 Cache invalidated - reloading options');
      loadAllOptions(true);
    });

    return unsubscribe;
  }, [currentUser?.regionalOffice]);

  // Manual refresh function
  const handleRefreshOptions = async () => {
    setIsRefreshing(true);
    try {
      await refreshSelectOptions();
      await loadAllOptions(true);
      alert('✅ Options refreshed successfully!');
    } catch (error) {
      console.error('Error refreshing options:', error);
      alert('❌ Failed to refresh options');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Clear search box when starting a fresh quote
  useEffect(() => {
    if (!quoteData?.id && !quoteData?.referenceNo) {
      setSearchValue(null);
    }
  }, [quoteData]);

  // Validation for compulsory fields
  const validateForm = () => {
    const required = ["underwriter", "insured", "occupancy", "security", "currency"];
    const newErrors = {};

    required.forEach((key) => {
      if (!quoteData[key] || (typeof quoteData[key] === "object" && !quoteData[key].value)) {
        newErrors[key] = true;
      }
    });

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      alert("Please fill in all required fields before continuing.");
      return false;
    }
    return true;
  };

  // Load search results from backend
  const loadOptions = async (inputValue) => {
    if (!inputValue || inputValue.trim().length < 2) return [];
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/quotes/search?reference=${encodeURIComponent(inputValue.trim())}`
      );
      return (response.data.quotes || []).map((q) => ({
        label: `${q.reference_number} – ${q.quoteData?.insured || "N/A"}`,
        value: q.id,
        quote: q,
      }));
    } catch (error) {
      console.error("Error fetching quotes:", error);
      return [];
    }
  };

  const handleSelectQuote = (selectedOption) => {
    if (!selectedOption) {
      setSearchValue(null);
      return;
    }
    
    const { quote } = selectedOption;
    setSearchValue(selectedOption);
    
    // Load the quote data
    setQuoteData({
      ...quote.quoteData,
      premiumCalculations: quote.premiumCalculations,
      referenceNo: quote.reference_number,
      id: quote.id,
    });
  };

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setQuoteData((prev) => ({ ...prev, [id]: value }));
  };

  const handleSelectChange = (field, option) => {
    setQuoteData((prev) => ({ ...prev, [field]: option }));
  };

  if (loadingOptions) {
    return (
      <div className="luxury-form-container">
        <header className="luxury-form-header">
          <div className="form-header-left">
            <div className="form-header-icon-wrapper">
              <span>📋</span>
            </div>
            <div className="form-header-title-group">
              <h1 className="form-header-title">Basic Info</h1>
              <span className="form-header-subtitle">Step 1 of 4: General Information</span>
            </div>
          </div>
        </header>
        <div className="luxury-form-card">
          <div style={{ textAlign: 'center', padding: '60px' }}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>⏳</div>
            <p style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>Loading form options...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="luxury-form-container">
      {/* Luxury Form Header */}
      <header className="luxury-form-header">
        <div className="form-header-left">
          <div className="form-header-icon-wrapper">
            <span>📋</span>
          </div>
          <div className="form-header-title-group">
            <h1 className="form-header-title">Basic Info</h1>
            <span className="form-header-subtitle">Step 1 of 4: General Information</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={handleRefreshOptions}
            disabled={isRefreshing}
            className="btn-luxury-gold"
          >
            {isRefreshing ? '🔄 Refreshing...' : '🔄 Refresh Options'}
          </button>
          <button onClick={() => setCurrentView("home")} className="btn-luxury-secondary" style={{ padding: '8px 16px', fontSize: '13px', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
            Home
          </button>
          <button onClick={() => setCurrentView("landing")} className="btn-luxury-secondary" style={{ padding: '8px 16px', fontSize: '13px', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
            Dashboard
          </button>
        </div>
      </header>

      <div className="luxury-form-card">
        {/* Progress Stepper */}
        <div className="progress-stepper">
          <div className="step-item active">
            <div className="step-dot">1</div>
            <span className="step-label">Basic Info</span>
          </div>
          <div className="step-item">
            <div className="step-dot">2</div>
            <span className="step-label">Risk Details</span>
          </div>
          <div className="step-item">
            <div className="step-dot">3</div>
            <span className="step-label">Additional</span>
          </div>
          <div className="step-item">
            <div className="step-dot">4</div>
            <span className="step-label">Quotation</span>
          </div>
        </div>

        {/* 🔍 Search Box */}
        <section style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
            Load Existing Quote
          </h2>
          <div className="luxury-form-group">
            <label className="luxury-label">Search Quote by Reference (Optional)</label>
            <div className="luxury-select-container">
              <AsyncSelect
                cacheOptions
                defaultOptions
                loadOptions={loadOptions}
                onChange={handleSelectQuote}
                value={searchValue}
                placeholder="Type reference number to load existing quote..."
                isClearable
              />
            </div>
          </div>
        </section>

        {/* Row 1 - Office & Assignment */}
        <section style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
            Office & Assignment
          </h2>
          <div className="luxury-form-row">
            <div className="luxury-form-group">
              <label className="luxury-label">Regional Office</label>
              <input
                type="text"
                className="luxury-input"
                value={currentUser?.regionalOffice || ""}
                disabled
              />
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">Underwriter <span style={{ color: "var(--color-accent)" }}>*</span></label>
              <div className="luxury-select-container">
                <Select
                  options={underwriterOptions}
                  value={quoteData.underwriter}
                  onChange={(opt) => handleSelectChange("underwriter", opt)}
                  className={errors.underwriter ? "luxury-input-error" : ""}
                  placeholder="Select Underwriter"
                  isClearable
                />
              </div>
              {errors.underwriter && <span className="error-text">Required</span>}
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">Created By</label>
              <input
                type="text"
                className="luxury-input"
                value={currentUser?.username || ""}
                disabled
              />
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">Reference No.</label>
              <input
                type="text"
                className="luxury-input"
                id="referenceNo"
                value={quoteData.referenceNo || "Auto-generated on save"}
                disabled
              />
            </div>
          </div>
        </section>

        {/* Row 2 - Client Details */}
        <section style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
            Client Details
          </h2>
          <div className="luxury-form-row">
            <div className="luxury-form-group">
              <label className="luxury-label">Insured <span style={{ color: "var(--color-accent)" }}>*</span></label>
              <input
                type="text"
                className={`luxury-input ${errors.insured ? "luxury-input-error" : ""}`}
                id="insured"
                value={quoteData.insured || ""}
                onChange={handleInputChange}
              />
              {errors.insured && <span className="error-text">Required</span>}
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">Cedant</label>
              <input
                type="text"
                className="luxury-input"
                id="cedant"
                value={quoteData.cedant || ""}
                onChange={handleInputChange}
              />
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">Broker</label>
              <input
                type="text"
                className="luxury-input"
                id="broker"
                value={quoteData.broker || ""}
                onChange={handleInputChange}
              />
            </div>
          </div>
        </section>

        {/* Row 3 - Risk Classification */}
        <section style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
            Risk Classification
          </h2>
          <div className="luxury-form-row">
            <div className="luxury-form-group">
              <label className="luxury-label">Reinsurance Type</label>
              <input
                type="text"
                className="luxury-input"
                id="reinsuranceType"
                value="Facultative Proportional"
                readOnly
              />
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">UW Status</label>
              <div className="luxury-select-container">
                <Select
                  options={uwStatusOptions}
                  value={quoteData.uwStatus}
                  onChange={(opt) => handleSelectChange("uwStatus", opt)}
                  placeholder="Select Status"
                />
              </div>
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">Occupancy <span style={{ color: "var(--color-accent)" }}>*</span></label>
              <div className="luxury-select-container">
                <Select
                  options={occupancyOptions}
                  value={quoteData.occupancy}
                  onChange={(opt) => handleSelectChange("occupancy", opt)}
                  className={errors.occupancy ? "luxury-input-error" : ""}
                  placeholder="Select Occupancy"
                />
              </div>
              {errors.occupancy && <span className="error-text">Required</span>}
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">Security <span style={{ color: "var(--color-accent)" }}>*</span></label>
              <div className="luxury-select-container">
                <Select
                  options={securityOptions}
                  value={quoteData.security}
                  onChange={(opt) => handleSelectChange("security", opt)}
                  className={errors.security ? "luxury-input-error" : ""}
                  placeholder="Select Security"
                />
              </div>
              {errors.security && <span className="error-text">Required</span>}
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">Currency <span style={{ color: "var(--color-accent)" }}>*</span></label>
              <div className="luxury-select-container">
                <Select
                  options={currencyOptions}
                  value={quoteData.currency}
                  onChange={(opt) => handleSelectChange("currency", opt)}
                  className={errors.currency ? "luxury-input-error" : ""}
                  placeholder="Select Currency"
                />
              </div>
              {errors.currency && <span className="error-text">Required</span>}
            </div>
          </div>
        </section>

        {/* Next button with validation */}
        <div className="luxury-form-actions">
          <small style={{ color: 'var(--color-grey-500)' }}>
            <span style={{ color: 'var(--color-accent)' }}>*</span> Compulsory Fields
          </small>
          <button
            onClick={() => {
              if (validateForm()) setCurrentView("riskDetails");
            }}
            className="btn-luxury-primary"
          >
            Next Step: Risk Details ➔
          </button>
        </div>
      </div>
    </div>
  );
};


export default BasicInfo;
