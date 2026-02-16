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

  return (
    <div className="luxury-form-container">
      {/* Luxury Form Header */}
      <header className="luxury-form-header">
        <div className="form-header-left">
          <div className="form-header-icon-wrapper">
            <span>🛡️</span>
          </div>
          <div className="form-header-title-group">
            <h1 className="form-header-title">Risk Details</h1>
            <span className="form-header-subtitle">Step 2 of 4: Coverage & Limits</span>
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
          <div style={{ textAlign: 'right', marginRight: '10px' }}>
            <div style={{ color: 'var(--color-secondary)', fontSize: '11px', fontWeight: 'bold' }}>
              SECURE SYSTEM
            </div>
            <div style={{ color: '#999', fontSize: '10px' }}>
              {new Date(lastCacheUpdate).toLocaleTimeString()}
            </div>
          </div>
          <button onClick={() => setCurrentView("home")} className="btn-luxury-secondary" style={{ padding: '8px 16px', fontSize: '13px', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
            Home
          </button>
          <button onClick={() => setCurrentView("landing")} className="btn-luxury-secondary" style={{ padding: '8px 16px', fontSize: '13px', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
            Dashboard
          </button>
          <button onClick={() => setCurrentView("basicInfo")} className="btn-luxury-secondary" style={{ padding: '8px 16px', fontSize: '13px', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
            Back to Step 1
          </button>
        </div>
      </header>

      <div className="luxury-form-card">
        {/* Progress Stepper */}
        <div className="progress-stepper">
          <div className="step-item completed">
            <div className="step-dot">✓</div>
            <span className="step-label">Basic Info</span>
          </div>
          <div className="step-item active">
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

        <section style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
            Financial Limits & Liability
          </h2>

          {/* Row 1 - Limits */}
          <div className="luxury-form-row">
            <div className="luxury-form-group">
              <label className="luxury-label">Property Damage Limit <span style={{ color: "var(--color-accent)" }}>*</span></label>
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
                className={errors.propDamageLimit ? "luxury-input-error" : ""}
                inputClassName="luxury-input"
              />
              {errors.propDamageLimit && <span className="error-text">Required</span>}
            </div>

            <div className="luxury-form-group">
              <label className="luxury-label">Business Interruption Limit</label>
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
                inputClassName="luxury-input"
              />
            </div>

            <div className="luxury-form-group">
              <label className="luxury-label">Terrorism Liability Limit</label>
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
                inputClassName="luxury-input"
              />
            </div>
          </div>

          <div className="luxury-form-row">
            <div className="luxury-form-group">
              <label className="luxury-label">100% Total Sum Insured (TSI)</label>
              <InputNumber
                id="tsi"
                value={getDisplayValue(quoteData.tsi)}
                mode="decimal"
                useGrouping={true}
                min={0}
                inputClassName="luxury-input"
                style={{ backgroundColor: 'var(--color-grey-100)', fontWeight: 'bold' }}
                disabled
                readOnly
              />
            </div>

            <div className="luxury-form-group">
              <label className="luxury-label">Policy / Loss Limit <span style={{ color: "var(--color-accent)" }}>*</span></label>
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
                className={errors.lossLimit ? "luxury-input-error" : ""}
                inputClassName="luxury-input"
              />
              {errors.lossLimit && <span className="error-text">Required</span>}
            </div>

            <div className="luxury-form-group">
              <label className="luxury-label">Top Location Limit</label>
              <InputNumber
                id="topLocLimit"
                value={getDisplayValue(quoteData.topLocLimit)}
                onValueChange={(e) => {
                  const value = safeNumber(e.value);
                  handleInputChange({ target: { id: "topLocLimit", value } });
                }}
                mode="decimal"
                useGrouping={true}
                min={0}
                inputClassName="luxury-input"
              />
            </div>
          </div>
        </section>

        <section style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
            Policy Period & Specifics
          </h2>

          <div className="luxury-form-row">
            <div className="luxury-form-group">
              <label className="luxury-label">Cover Period</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <DatePicker
                  className="luxury-input"
                  selected={quoteData.startDate}
                  onChange={(date) => handleDateChange("startDate", date)}
                  selectsStart
                  startDate={quoteData.startDate}
                  endDate={quoteData.endDate}
                  placeholderText="📅 Start Date"
                />
                <DatePicker
                  className="luxury-input"
                  selected={quoteData.endDate}
                  onChange={(date) => handleDateChange("endDate", date)}
                  selectsEnd
                  startDate={quoteData.startDate}
                  endDate={quoteData.endDate}
                  minDate={quoteData.startDate}
                  placeholderText="📅 End Date"
                />
              </div>
            </div>

            <div className="luxury-form-group">
              <label className="luxury-label">Basis of Acceptance <span style={{ color: "var(--color-accent)" }}>*</span></label>
              <div className="luxury-select-container">
                <Select
                  options={boaOptions}
                  value={quoteData.boa}
                  onChange={(opt) => handleSelectChange("boa", opt)}
                  placeholder="Select Basis"
                  className={errors.boa ? "luxury-input-error" : ""}
                  isLoading={loadingOptions}
                />
              </div>
              {errors.boa && <span className="error-text">Required</span>}
            </div>
          </div>

          <div className="luxury-form-row">
            <div className="luxury-form-group">
              <label className="luxury-label">Africa Re's Share <span style={{ color: "var(--color-accent)" }}>*</span></label>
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
                suffix="%"
                className={errors.arcShare ? "luxury-input-error" : ""}
                inputClassName="luxury-input"
              />
              {errors.arcShare && <span className="error-text">Required</span>}
            </div>

            <div className="luxury-form-group">
              <label className="luxury-label">ARC Liability</label>
              <InputNumber
                id="arcLiability"
                value={getDisplayValue(quoteData.arcLiability)}
                mode="decimal"
                useGrouping={true}
                min={0}
                inputClassName="luxury-input"
                style={{ backgroundColor: 'var(--color-grey-100)', fontWeight: 'bold' }}
                readOnly
                disabled
              />
            </div>
          </div>
        </section>

        <section style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
            Regulatory & Risk Indicators
          </h2>

          <div className="luxury-form-row">
            <div className="luxury-form-group" style={{ flex: '2' }}>
              <label className="luxury-label">Applicable Policy Wording <span style={{ color: "var(--color-accent)" }}>*</span></label>
              <div className="luxury-select-container">
                <Select
                  options={policyWordingOptions}
                  value={quoteData.policyWording}
                  onChange={(opt) => handleSelectChange("policyWording", opt)}
                  className={errors.policyWording ? "luxury-input-error" : ""}
                  placeholder="Select Policy Wording"
                  isLoading={loadingOptions}
                />
              </div>
              {errors.policyWording && <span className="error-text">Required</span>}
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label htmlFor="t3i" style={{ fontSize: '14px', fontWeight: 'semibold', color: 'var(--color-primary)', cursor: 'pointer' }}>
                  Enable T3L Clause
                </label>
              </div>
            </div>

            <div className="luxury-form-group" style={{ flex: '3' }}>
              <label className="luxury-label">Risk Qualifiers</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: 'var(--bg-light-bg)', padding: '15px', borderRadius: 'var(--radius-base)', border: '1px solid var(--border-light)' }}>
                {[
                  { id: 'warCoverageRequired', label: 'War Coverage Required' },
                  { id: 'miningRisk', label: 'Mining Risk' },
                  { id: 'governmentAsset', label: 'Government Asset' },
                  { id: 'pastThreats', label: 'Past PV Threats' }
                ].map(check => (
                  <label key={check.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                    <input
                      type="checkbox"
                      id={check.id}
                      checked={quoteData[check.id] === "yes"}
                      onChange={(e) =>
                        setQuoteData((prev) => ({
                          ...prev,
                          [check.id]: e.target.checked ? "yes" : "no",
                        }))
                      }
                      style={{ width: '16px', height: '16px' }}
                    />
                    {check.label}
                  </label>
                ))}
              </div>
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
              if (validateForm()) setCurrentView("additionalRiskDetail");
            }}
            className="btn-luxury-primary"
          >
            Next Step: Geographic Detail ➔
          </button>
        </div>
      </div>
    </div>
  );

};


export default RiskDetails;
