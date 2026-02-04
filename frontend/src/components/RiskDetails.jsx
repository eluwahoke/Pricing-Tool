import React, { useState, useEffect } from "react";
import Select from "react-select";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { InputNumber } from "primereact/inputnumber";
import { 
  getPolicyWordingOptions,
  getBoaOptions,
  onCacheInvalidated,
  refreshSelectOptions
} from "../utils/selectOptions";
//import { useReferralWatcher } from "../hooks/useReferralValidation";
import { useComprehensiveReferralValidation } from "../hooks/useComprehensiveReferralValidation";

const RiskDetails = ({ setCurrentView, quoteData, setQuoteData }) => {
  //useReferralWatcher(quoteData);
  useComprehensiveReferralValidation(quoteData);
  const [errors, setErrors] = useState({});
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Dynamic select options state
  const [policyWordingOptions, setPolicyWordingOptions] = useState([]);
  const [boaOptions, setBoaOptions] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  // 🆕 State to track last cache update
  const [lastCacheUpdate, setLastCacheUpdate] = useState(Date.now());

  // Load select options on mount
  const loadAllOptions = async (forceRefresh = false) => {
    console.log('📥 Loading options for RiskDetails...', { forceRefresh });
    setLoadingOptions(true);
    try {
      const [policyWording, boa] = await Promise.all([
        getPolicyWordingOptions(forceRefresh),
        getBoaOptions(forceRefresh)
      ]);
      
      console.log('📦 Loaded policy wording options:', policyWording.length);
      console.log('📦 Loaded boa options:', boa.length);
      
      setPolicyWordingOptions(policyWording);
      setBoaOptions(boa);
      setLastCacheUpdate(Date.now());
    } catch (error) {
      console.error('Error loading select options:', error);
    } finally {
      setLoadingOptions(false);
    }
  };

  useEffect(() => {
    loadAllOptions();

    // Listen for cache invalidation events
    const unsubscribe = onCacheInvalidated(() => {
      console.log('🔔 RiskDetails: Cache invalidated - reloading options');
      loadAllOptions(true);
    });

    return unsubscribe;
  }, []);

  // Manual refresh function
  const handleRefreshOptions = async () => {
    setIsRefreshing(true);
    try {
      console.log('🔄 Manual refresh triggered...');
      await refreshSelectOptions();
      await loadAllOptions(true);
      alert('✅ Options refreshed successfully! Latest data loaded from CSV.');
    } catch (error) {
      console.error('Error refreshing options:', error);
      alert('❌ Failed to refresh options');
    } finally {
      setIsRefreshing(false);
    }
  };

  // ✅ Helper function to safely parse numbers
  const safeNumber = (value) => {
    if (value === null || value === undefined || value === "") return 0;
    const num = Number(value);
    return isNaN(num) ? 0 : num;
  };

  // ✅ Helper to get clean display value for InputNumber
  const getDisplayValue = (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === 'number' && isNaN(value)) return 0;
    return value;
  };

  // ✅ Clean up any NaN values when component loads
  useEffect(() => {
    const numericFields = [
      'propDamageLimit', 'businessintLimit', 'terrorismLimit', 
      'tsi', 'lossLimit', 'topLocLimit', 'arcShare', 'arcLiability'
    ];
    
    const cleanedData = {};
    let hasNaN = false;
    
    numericFields.forEach(field => {
      const value = quoteData[field];
      if (typeof value === 'number' && isNaN(value)) {
        console.log(`🧹 Cleaning NaN from field: ${field}`);
        cleanedData[field] = 0;
        hasNaN = true;
      }
    });
    
    if (hasNaN) {
      console.log('🧹 Cleaning NaN values from quoteData');
      setQuoteData(prev => ({ ...prev, ...cleanedData }));
    }
  }, []);

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setQuoteData((prev) => ({ ...prev, [id]: value }));
  };

  const handleSelectChange = (field, option) => {
    console.log(`📝 Select changed: ${field} =`, option);
    setQuoteData((prev) => ({ ...prev, [field]: option }));
  };

  const handleDateChange = (field, date) => {
    setQuoteData((prev) => ({ ...prev, [field]: date }));
  };

  const validateForm = () => {
    const required = ["propDamageLimit", "lossLimit", "policyWording", "boa", "arcShare"];
    const newErrors = {};

    required.forEach((key) => {
      if (
        !quoteData[key] ||
        (typeof quoteData[key] === "object" && !quoteData[key].value)
      ) {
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

  // ✅ Fixed TSI calculation with safe number handling
  const updateTSI = (updatedValues = {}) => {
    const pd = safeNumber(updatedValues.propDamageLimit ?? quoteData.propDamageLimit);
    const bi = safeNumber(updatedValues.businessintLimit ?? quoteData.businessintLimit);
    const t = safeNumber(updatedValues.terrorismLimit ?? quoteData.terrorismLimit);

    const tsi = pd + bi + t;

    setQuoteData(prev => ({ ...prev, tsi }));
  };

  // ✅ Fixed ARC Liability calculation with safe number handling
  const updateArcLiability = (updated = {}) => {
    const loss = safeNumber(updated.lossLimit ?? quoteData.lossLimit);
    const share = safeNumber(updated.arcShare ?? quoteData.arcShare);

    const arcLiability = loss * (share / 100);

    setQuoteData(prev => ({ ...prev, arcLiability }));
  };

  if (loadingOptions) {
    return (
      <div className="pricing-tool-container">
        <header className="landing-header">
          <div className="logo-container">
            <img src="/arclogo2.png" alt="ARC Logo" className="arc-logo" />
          </div>
          <h1>Risk Details</h1>
        </header>
        <main className="tool-main">
          <div className="tool-content">
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <div style={{ fontSize: '48px', marginBottom: '20px' }}>⏳</div>
              <p>Loading form options from CSV...</p>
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
        <h1>Risk Details</h1>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button 
            onClick={handleRefreshOptions}
            disabled={isRefreshing}
            className="btn-secondary"
            style={{ padding: '8px 16px' }}
            title="Refresh dropdown options from CSV"
          >
            {isRefreshing ? '🔄 Refreshing...' : '🔄 Refresh Options'}
          </button>
          <small style={{ color: '#999', fontSize: '11px' }}>
            Last updated: {new Date(lastCacheUpdate).toLocaleTimeString()}
          </small>
          <button onClick={() => setCurrentView("basicInfo")} className="btn-back">
            Back
          </button>
        </div>
      </header>

      <main className="tool-main">
        <div className="tool-content">

          {/* Row 3 */}
          <div className="form-row">
            <div className="form-group">
              <label>Property Damage Limit<span style={{ color: "red" }}>*</span></label>
              <InputNumber
                id="propDamageLimit"
                value={getDisplayValue(quoteData.propDamageLimit)}
                onValueChange={(e) => {
                  const value = safeNumber(e.value);
                  handleInputChange({ target: { id: "propDamageLimit", value } });
                  updateTSI({ propDamageLimit: value });
                }}
                mode="decimal"
                useGrouping={true}
                min={0}
                className={`form-input ${errors.propDamageLimit ? "input-error" : ""}`}
              />
            </div>

            <div className="form-group">
              <label>Business Interruption Limit</label>
              <InputNumber
                id="businessintLimit"
                value={getDisplayValue(quoteData.businessintLimit)}
                onValueChange={(e) => {
                  const value = safeNumber(e.value);
                  handleInputChange({ target: { id: "businessintLimit", value } });
                  updateTSI({ businessintLimit: value });
                }}
                mode="decimal"
                useGrouping={true}
                min={0}
                className="form-input w-full"
              />
            </div>
            
            <div className="form-group">
              <label>Terrorism Liability Limit </label>
              <InputNumber
                id="terrorismLimit"
                value={getDisplayValue(quoteData.terrorismLimit)}
                onValueChange={(e) => {
                  const value = safeNumber(e.value);
                  handleInputChange({ target: { id: "terrorismLimit", value } });
                  updateTSI({ terrorismLimit: value });
                }}
                mode="decimal"
                useGrouping={true}
                min={0}
                className="form-input w-full"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>100% Total Sum Insured (TSI)</label>
              <InputNumber
                id="tsi"
                value={getDisplayValue(quoteData.tsi)}
                mode="decimal"
                useGrouping={true}
                min={0}
                className="form-input w-full"
                disabled
                readOnly
              />
            </div>   

            <div className="form-group">
              <label>Policy / Loss Limit <span style={{ color: "red" }}>*</span></label>
              <InputNumber
                id="lossLimit"
                value={getDisplayValue(quoteData.lossLimit)}
                onValueChange={(e) => {
                  const value = safeNumber(e.value);
                  handleInputChange({ target: { id: "lossLimit", value } });
                  updateArcLiability({ lossLimit: value });
                }}
                mode="decimal"
                useGrouping={true}
                min={0}
                className={`form-input ${errors.lossLimit ? "input-error" : ""}`}
              />
            </div>

            <div className="form-group">
              <label>Top Location Limit</label>
              <InputNumber
                id="topLocLimit"
                value={getDisplayValue(quoteData.topLocLimit)}
                onValueChange={(e) => {
                  const value = safeNumber(e.value);
                  handleInputChange({
                    target: { id: "topLocLimit", value },
                  });
                }}
                mode="decimal"
                useGrouping={true}
                min={0}
                step={1000}
                className="form-input w-full"
              />
            </div>
          </div>
          
          <div className="form-group date-group">
            <label>Cover Period</label>

            <div className="date-row-modern">
              <div className="date-input-wrapper">
                <DatePicker
                  className="date-input-modern"
                  calendarClassName="calendar-modern"
                  dayClassName={() => "calendar-modern-day"}
                  popperClassName="date-popper-modern"
                  selected={quoteData.startDate}
                  onChange={(date) => handleDateChange("startDate", date)}
                  selectsStart
                  startDate={quoteData.startDate}
                  endDate={quoteData.endDate}
                  placeholderText="Start Date"
                />
              </div>

              <div className="date-input-wrapper">
                <DatePicker
                  className="date-input-modern"
                  calendarClassName="calendar-modern"
                  dayClassName={() => "calendar-modern-day"}
                  popperClassName="date-popper-modern"
                  selected={quoteData.endDate}
                  onChange={(date) => handleDateChange("endDate", date)}
                  selectsEnd
                  startDate={quoteData.startDate}
                  endDate={quoteData.endDate}
                  minDate={quoteData.startDate}
                  placeholderText="End Date"
                />
              </div>
            </div>
          </div>

          {/* Row 5 - Using Dynamic Options */}
          <div className="form-row">
            <div className="form-group">
              <label>Basis of Acceptance <span style={{ color: "red" }}>*</span></label>
              <Select
                options={boaOptions}
                value={quoteData.boa}
                onChange={(opt) => handleSelectChange("boa", opt)}
                placeholder="Select Basis"
                className={errors.boa ? "input-error" : ""}
                isLoading={loadingOptions}
                noOptionsMessage={() => "No options found - check CSV file"}
              />
              {boaOptions.length === 0 && !loadingOptions && (
                <small style={{ color: 'red', fontSize: '12px' }}>
                  ⚠️ No BOA options found. Please add them in Admin Dashboard.
                </small>
              )}
            </div>

            <div className="form-group">
              <label>Proposed Africa Re's Share<span style={{ color: "red" }}>*</span></label>
              <InputNumber
                id="arcShare"
                value={getDisplayValue(quoteData.arcShare)}
                onValueChange={(e) => {
                  const value = safeNumber(e.value);
                  handleInputChange({ target: { id: "arcShare", value } });
                  updateArcLiability({ arcShare: value });
                }}
                mode="decimal"
                min={0}
                max={100}
                step={0.1}
                suffix="%"
                className={`form-input ${errors.arcShare ? "input-error" : ""}`}
              />
            </div>

            <div className="form-group">
              <label>ARC Liability</label>
              <InputNumber
                id="arcLiability"
                value={getDisplayValue(quoteData.arcLiability)}
                mode="decimal"
                useGrouping={true}
                min={0}
                className="form-input w-full"
                readOnly
                disabled
              />
            </div>
          </div>

          {/* Row 1 - Using Dynamic Options */}
          <div className="form-row">
            <fieldset className="outlined-div">
              <div className="form-group">
                <label>Applicable Policy Wording<span style={{ color: "red" }}>*</span></label>
                <Select
                  options={policyWordingOptions}
                  value={quoteData.policyWording}
                  onChange={(opt) => handleSelectChange("policyWording", opt)}
                  className={errors.policyWording ? "input-error" : ""}
                  placeholder="Select Policy Wording"
                  isLoading={loadingOptions}
                  noOptionsMessage={() => "No options found - check CSV file"}
                />
                {policyWordingOptions.length === 0 && !loadingOptions && (
                  <small style={{ color: 'red', fontSize: '12px' }}>
                    ⚠️ No policy wording options found. Please add them in Admin Dashboard.
                  </small>
                )}
                <div>
                  <label>T3L</label>
                  <input
                    type="checkbox"
                    id="t3i"
                    checked={quoteData.t3i === "T3L"}
                    onChange={(e) =>
                      setQuoteData((prev) => ({
                        ...prev,
                        t3i: e.target.checked ? "T3L" : "",
                      }))
                    }
                  />
                </div>
              </div>
            </fieldset>

            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  id="warCoverageRequired"
                  checked={quoteData.warCoverageRequired === "yes"}
                  onChange={(e) =>
                    setQuoteData((prev) => ({
                      ...prev,
                      warCoverageRequired: e.target.checked ? "yes" : "no",
                    }))
                  }
                />
                War Coverage Required
              </label>

              <label>
                <input
                  type="checkbox"
                  id="miningRisk"
                  checked={quoteData.miningRisk === "yes"}
                  onChange={(e) =>
                    setQuoteData((prev) => ({
                      ...prev,
                      miningRisk: e.target.checked ? "yes" : "no",
                    }))
                  }
                />
                Mining Risk
              </label>

              <label>
                <input
                  type="checkbox"
                  id="governmentAsset"
                  checked={quoteData.governmentAsset === "yes"}
                  onChange={(e) =>
                    setQuoteData((prev) => ({
                      ...prev,
                      governmentAsset: e.target.checked ? "yes" : "no",
                    }))
                  }
                />
                Government Asset
              </label>

              <label>
                <input
                  type="checkbox"
                  id="pastThreats"
                  checked={quoteData.pastThreats === "yes"}
                  onChange={(e) =>
                    setQuoteData((prev) => ({
                      ...prev,
                      pastThreats: e.target.checked ? "yes" : "no",
                    }))
                  }
                />
                Past PV threats/incidents
              </label>
            </div>
          </div>
           
          <button
            onClick={() => {
              if (validateForm()) setCurrentView("additionalRiskDetail");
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

export default RiskDetails;