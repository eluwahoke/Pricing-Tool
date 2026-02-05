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
      <div className="pricing-tool-container">
        <header className="landing-header">
          <div className="logo-container">
            <img src="/arclogo2.png" alt="ARC Logo" className="arc-logo" />
          </div>
          <h1>Basic Info</h1>
        </header>
        <main className="tool-main">
          <div className="tool-content">
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <div style={{ fontSize: '48px', marginBottom: '20px' }}>⏳</div>
              <p>Loading form options...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="pricing-tool-container">
      <header className="landing-header">
        <div className="logo-container">
          <img src="/arclogo2.png" alt="ARC Logo" className="arc-logo" />
        </div>
        <h1>Basic Info</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={handleRefreshOptions}
            disabled={isRefreshing}
            className="btn-secondary"
            style={{ padding: '8px 16px' }}
            title="Refresh dropdown options"
          >
            {isRefreshing ? '🔄 Refreshing...' : '🔄 Refresh Options'}
          </button>
          <button onClick={() => setCurrentView("landing")} className="btn-back">
            Back to Dashboard
          </button>
        </div>
      </header>

      <main className="tool-main">
        <div className="tool-content">
          {/* 🔍 Search Box */}
          <div className="form-group">
            <label>Search Quote by Reference (Optional)</label>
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

          {/* Row 1 */}
          <div className="form-row">
            <div className="form-group">
              <label>Regional Office</label>
              <input
                type="text"
                className="form-input"
                value={currentUser?.regionalOffice || ""}
                disabled
              />
            </div>
            <div className="form-group">
              <label>Underwriter <span style={{ color: "red" }}>*</span></label>
              <Select
                options={underwriterOptions}
                value={quoteData.underwriter}
                onChange={(opt) => handleSelectChange("underwriter", opt)}
                className={errors.underwriter ? "input-error" : ""}
                placeholder="Select Underwriter"
                isClearable
              />
            </div>
            <div className="form-group">
              <label>Created By</label>
              <input
                type="text"
                className="form-input"
                value={currentUser?.username || ""}
                disabled
              />
            </div>
            <div className="form-group">
              <label>Reference No.</label>
              <input
                type="text"
                className="form-input"
                id="referenceNo"
                value={quoteData.referenceNo || "Auto-generated on save"}
                disabled
              />
            </div>
          </div>

          {/* Row 2 */}
          <div className="form-row">
            <div className="form-group">
              <label>Insured <span style={{ color: "red" }}>*</span></label>
              <input
                type="text"
                className={`form-input ${errors.insured ? "input-error" : ""}`}
                id="insured"
                value={quoteData.insured || ""}
                onChange={handleInputChange}
              />
            </div>
            <div className="form-group">
              <label>Cedant</label>
              <input
                type="text"
                className="form-input"
                id="cedant"
                value={quoteData.cedant || ""}
                onChange={handleInputChange}
              />
            </div>
            <div className="form-group">
              <label>Broker</label>
              <input
                type="text"
                className="form-input"
                id="broker"
                value={quoteData.broker || ""}
                onChange={handleInputChange}
              />
            </div>
          </div>

          {/* Row 4 */}
          <div className="form-row">
            <div className="form-group">
              <label>Reinsurance Type</label>
              <input
                type="text"
                className="form-input"
                id="reinsuranceType"
                value="Facultative Proportional"
                readOnly
              />
            </div>
            <div className="form-group">
              <label>UW Status</label>
              <Select
                options={uwStatusOptions}
                value={quoteData.uwStatus}
                onChange={(opt) => handleSelectChange("uwStatus", opt)}
                placeholder="Select Status"
              />
            </div>
            <div className="form-group">
              <label>Occupancy <span style={{ color: "red" }}>*</span></label>
              <Select
                options={occupancyOptions}
                value={quoteData.occupancy}
                onChange={(opt) => handleSelectChange("occupancy", opt)}
                classNamePrefix={errors.occupancy ? "input-error" : ""}
                placeholder="Select Occupancy"
              />
            </div>
            <div className="form-group">
              <label>Security <span style={{ color: "red" }}>*</span></label>
              <Select
                options={securityOptions}
                value={quoteData.security}
                onChange={(opt) => handleSelectChange("security", opt)}
                classNamePrefix={errors.security ? "input-error" : ""}
                placeholder="Select Security"
              />
            </div>
            <div className="form-group">
              <label>Currency <span style={{ color: "red" }}>*</span></label>
              <Select
                options={currencyOptions}
                value={quoteData.currency}
                onChange={(opt) => handleSelectChange("currency", opt)}
                classNamePrefix={errors.currency ? "input-error" : ""}
                placeholder="Select Currency"
              />
            </div>
          </div>

          {/* Next button with validation */}
          <button
            onClick={() => {
              if (validateForm()) setCurrentView("riskDetails");
            }}
            className="btn-primary"
          >
            Next
          </button>
        </div>
      </main>
    </div>
  );
};

export default BasicInfo;