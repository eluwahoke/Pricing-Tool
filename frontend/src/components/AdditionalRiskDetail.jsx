import { toast } from "react-toastify";
import { useState, useEffect } from "react";
import Select from "react-select";
import { InputNumber } from "primereact/inputnumber";
import {
  getProjectLocationOptions,
  getCountryOptions,
  onCacheInvalidated,
  refreshSelectOptions
} from "../utils/selectOptions";
import { useReferralCountryCheck } from "../hooks/useReferralCountryCheck";
import { useEthiopiaPolicyValidation } from "../hooks/useEthiopiaPolicyValidation";
import { useReverseGeocode } from "../hooks/useReverseGeocode";
import LeafletMap from "./LeafletMap";
import { regionGroups } from "./SelectValues";
import { useComprehensiveReferralValidation } from "../hooks/useComprehensiveReferralValidation";

const AdditionalRiskDetail = ({ setCurrentView, quoteData, setQuoteData }) => {
  const [errors, setErrors] = useState({});
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Dynamic select options state
  const [projectLocationOptions, setProjectLocationOptions] = useState([]);
  const [countryOptions, setCountryOptions] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  useComprehensiveReferralValidation(quoteData);

  // 🆕 State to track last cache update
  const [lastCacheUpdate, setLastCacheUpdate] = useState(Date.now());

  const lat = Number.isFinite(quoteData.latitude) ? quoteData.latitude : null;
  const lon = Number.isFinite(quoteData.longitude) ? quoteData.longitude : null;

  const shouldRun = lat !== null && lon !== null;

  const { loading: rgLoading, result: rgResult, error: rgError } =
    useReverseGeocode(lat, lon, shouldRun);

  // Load select options on mount
  const loadAllOptions = async (forceRefresh = false) => {
    console.log('📥 Loading options for AdditionalRiskDetail...', { forceRefresh });
    setLoadingOptions(true);
    try {
      const [projectLocation, country] = await Promise.all([
        getProjectLocationOptions(forceRefresh),
        getCountryOptions(forceRefresh)
      ]);

      console.log('📦 Loaded project location options:', projectLocation.length);
      console.log('📦 Loaded country options:', country.length);

      setProjectLocationOptions(projectLocation);
      setCountryOptions(country);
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
      console.log('🔔 AdditionalRiskDetail: Cache invalidated - reloading options');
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

  useEffect(() => {
    if (!rgResult || loadingOptions) return;

    console.log("🔍 Reverse Geocode RESULT:", rgResult);

    const detectedCountry = rgResult.countryLabel?.trim() || "";
    const detectedRegion = rgResult.region?.trim() || "";
    const detectedCity = rgResult.city?.trim() || "";

    // Always update city + region from reverse-geocode
    setQuoteData(prev => ({
      ...prev,
      city: detectedCity,
      region: detectedRegion
    }));

    // Try to match detected country with dropdown options
    const match = findCountryMatch(detectedCountry, detectedRegion);

    if (!match) {
      toast.warning(`Country "${detectedCountry}" is not in the dropdown list.`, {
        className: "toast-large-centered",
      });
      return;
    }

    // If country already matches, don't re-trigger
    if (quoteData.country?.label === match.label) return;

    // Auto-select the detected country
    setQuoteData(prev => ({
      ...prev,
      country: match
    }));
  }, [rgResult, loadingOptions, countryOptions]);

  const { isReferral } = useReferralCountryCheck(quoteData.country?.label);

  const { validateEthiopiaPolicy } = useEthiopiaPolicyValidation();

  const handleNext = () => {
    const isValidEthiopia = validateEthiopiaPolicy(
      quoteData.country,
      quoteData.policyWording,
      quoteData.t3l
    );

    if (!isValidEthiopia) {
      toast.warning(
        "Ethiopia policy rules triggered – please review, but you can continue."
      );
    }

    if (!validateForm()) {
      return false;
    }

    return true;
  };

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setQuoteData((prev) => ({ ...prev, [id]: value }));
  };

  const handleSelectChange = (field, option) => {
    console.log(`📝 Select changed: ${field} =`, option);
    setQuoteData((prev) => ({ ...prev, [field]: option }));
  };

  const validateForm = () => {
    const required = ["country", "pdDeductible", "longitude", "latitude"];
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

  function findCountryMatch(detectedCountry, detectedRegion) {
    if (!detectedCountry) return null;

    const countryLower = detectedCountry.toLowerCase();
    const regionLower = detectedRegion?.toLowerCase() || "";

    if (regionGroups[detectedCountry]) {
      for (const group of regionGroups[detectedCountry]) {
        if (group.contains.some(c => regionLower.includes(c))) {
          return countryOptions.find(opt => opt.label === group.label);
        }
      }

      return countryOptions.find(opt =>
        opt.label.includes(detectedCountry) && opt.label.includes("Others")
      );
    }

    return countryOptions.find(
      opt => opt.label.toLowerCase() === countryLower
    );
  }

  return (
    <div className="luxury-form-container">
      {/* Luxury Form Header */}
      <header className="luxury-form-header">
        <div className="form-header-left">
          <div className="form-header-icon-wrapper">
            <span>📍</span>
          </div>
          <div className="form-header-title-group">
            <h1 className="form-header-title">Geographic Detail</h1>
            <span className="form-header-subtitle">Step 3 of 4: Location & Risk Profile</span>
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
              GLOBAL DATABASE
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
          <button onClick={() => setCurrentView("riskDetails")} className="btn-luxury-secondary" style={{ padding: '8px 16px', fontSize: '13px', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
            Back to Step 2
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
          <div className="step-item completed">
            <div className="step-dot">✓</div>
            <span className="step-label">Risk Details</span>
          </div>
          <div className="step-item active">
            <div className="step-dot">3</div>
            <span className="step-label">Additional</span>
          </div>
          <div className="step-item">
            <div className="step-dot">4</div>
            <span className="step-label">Quotation</span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '40px' }}>
          {/* Left Column - Location & Construction */}
          <div className="left-column">
            <section style={{ marginBottom: '30px' }}>
              <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
                Location Intelligence
              </h2>

              <div className="luxury-form-row">
                <div className="luxury-form-group">
                  <label className="luxury-label">Country <span style={{ color: "var(--color-accent)" }}>*</span></label>
                  <div className="luxury-select-container">
                    <Select
                      value={quoteData.country}
                      options={countryOptions}
                      onChange={(opt) => handleSelectChange("country", opt)}
                      className={errors.country ? "luxury-input-error" : ""}
                      placeholder="Select Country"
                      isLoading={loadingOptions}
                    />
                  </div>
                  {errors.country && <span className="error-text">Required</span>}
                </div>
              </div>

              <div className="luxury-form-row">
                <div className="luxury-form-group">
                  <label className="luxury-label">City</label>
                  <input
                    type="text"
                    className="luxury-input"
                    value={quoteData.city || ""}
                    onChange={(e) => setQuoteData(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="Enter city"
                  />
                </div>
                <div className="luxury-form-group">
                  <label className="luxury-label">Region</label>
                  <input
                    type="text"
                    className="luxury-input"
                    value={quoteData.region || ""}
                    onChange={(e) => setQuoteData(prev => ({ ...prev, region: e.target.value }))}
                    placeholder="Enter region"
                  />
                </div>
              </div>

              <div className="luxury-form-row">
                <div className="luxury-form-group">
                  <label className="luxury-label">Latitude <span style={{ color: "var(--color-accent)" }}>*</span></label>
                  <InputNumber
                    value={quoteData.latitude ?? null}
                    onValueChange={(e) => setQuoteData(prev => ({ ...prev, latitude: e.value }))}
                    mode="decimal"
                    min={-90}
                    max={90}
                    inputClassName="luxury-input"
                  />
                </div>
                <div className="luxury-form-group">
                  <label className="luxury-label">Longitude <span style={{ color: "var(--color-accent)" }}>*</span></label>
                  <InputNumber
                    value={quoteData.longitude ?? null}
                    onValueChange={(e) => setQuoteData(prev => ({ ...prev, longitude: e.value }))}
                    mode="decimal"
                    min={-180}
                    max={180}
                    inputClassName="luxury-input"
                  />
                </div>
              </div>
            </section>

            <section style={{ marginBottom: '30px' }}>
              <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
                Project Specifics
              </h2>

              <div className="luxury-form-row">
                <div className="luxury-form-group">
                  <label className="luxury-label">Construction Risk</label>
                  <div style={{ display: 'flex', gap: '20px', padding: '10px 0' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="constructionRisk"
                        value="yes"
                        checked={quoteData.constructionRisk === "yes"}
                        onChange={handleInputChange}
                        style={{ width: '18px', height: '18px' }}
                      />
                      Yes
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="constructionRisk"
                        value="no"
                        checked={quoteData.constructionRisk === "no"}
                        onChange={handleInputChange}
                        style={{ width: '18px', height: '18px' }}
                      />
                      No
                    </label>
                  </div>
                </div>

                <div className="luxury-form-group">
                  <label className="luxury-label">Duration (Months)</label>
                  <input
                    type="number"
                    className="luxury-input"
                    id="duration"
                    value={quoteData.duration || ""}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="luxury-form-row">
                <div className="luxury-form-group">
                  <label className="luxury-label">Level of Completion</label>
                  <InputNumber
                    value={quoteData.levelOfCompletion ?? null}
                    onValueChange={(e) => setQuoteData(prev => ({ ...prev, levelOfCompletion: e.value }))}
                    mode="decimal"
                    min={0}
                    max={100}
                    suffix="%"
                    inputClassName="luxury-input"
                  />
                </div>
                <div className="luxury-form-group">
                  <label className="luxury-label">Project Location</label>
                  <div className="luxury-select-container">
                    <Select
                      options={projectLocationOptions}
                      value={quoteData.projectLocation}
                      onChange={(opt) => handleSelectChange("projectLocation", opt)}
                      placeholder="Select Location"
                      isLoading={loadingOptions}
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column - Map & Deductibles */}
          <div className="right-column">
            <section style={{ marginBottom: '30px' }}>
              <div style={{ background: '#fff', padding: '15px', borderRadius: 'var(--radius-base)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
                <label className="luxury-label" style={{ marginBottom: '10px' }}>Geographic Mapping</label>
                <div style={{ borderRadius: 'var(--radius-base)', overflow: 'hidden', border: '1px solid #ddd' }}>
                  <LeafletMap
                    lat={quoteData.latitude}
                    lon={quoteData.longitude}
                    height={300}
                    onLocationSelected={(newLat, newLon) => {
                      setQuoteData(prev => ({
                        ...prev,
                        latitude: newLat,
                        longitude: newLon,
                      }));
                    }}
                  />
                </div>
                <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <small style={{ color: 'var(--color-primary)', fontWeight: 'semibold' }}>
                    {rgLoading ? "🌍 Locating..." : rgResult?.countryLabel ? `🌍 ${rgResult.countryLabel}${rgResult.city ? ' • ' + rgResult.city : ''}` : "Select point on map"}
                  </small>
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteData(prev => ({
                        ...prev,
                        country: null, city: "", region: "", latitude: null, longitude: null
                      }));
                    }}
                    style={{ fontSize: '11px', color: 'var(--color-accent)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Clear Map
                  </button>
                </div>
              </div>
            </section>

            <section style={{ marginBottom: '30px' }}>
              <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
                Financial Deductibles
              </h2>
              <div className="luxury-form-row" style={{ gridTemplateColumns: '1fr' }}>
                <div className="luxury-form-group">
                  <label className="luxury-label">PD Deductible <span style={{ color: "var(--color-accent)" }}>*</span></label>
                  <InputNumber
                    id="pdDeductible"
                    value={quoteData.pdDeductible ?? null}
                    onValueChange={(e) => handleInputChange({ target: { id: "pdDeductible", value: e.value } })}
                    mode="decimal"
                    useGrouping={true}
                    min={0}
                    className={errors.pdDeductible ? "luxury-input-error" : ""}
                    inputClassName="luxury-input"
                  />
                  {errors.pdDeductible && <span className="error-text">Required</span>}
                </div>
                <div className="luxury-form-group">
                  <label className="luxury-label">BI Deductible (Days)</label>
                  <InputNumber
                    id="biDeductible"
                    value={quoteData.biDeductible ?? null}
                    onValueChange={(e) => handleInputChange({ target: { id: "biDeductible", value: e.value } })}
                    mode="decimal"
                    min={0}
                    inputClassName="luxury-input"
                  />
                </div>
                <div className="luxury-form-group">
                  <label className="luxury-label">TPL Deductible</label>
                  <InputNumber
                    id="tplDeductible"
                    value={quoteData.tplDeductible ?? null}
                    onValueChange={(e) => handleInputChange({ target: { id: "tplDeductible", value: e.value } })}
                    mode="decimal"
                    useGrouping={true}
                    min={0}
                    inputClassName="luxury-input"
                  />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Subjectives section */}
        <section style={{ marginTop: '20px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
            Broker / Underwriting Subjectivities
          </h2>
          <div className="luxury-form-row">
            <div className="luxury-form-group">
              <label className="luxury-label">Subjectivity 1</label>
              <input type="text" className="luxury-input" id="subjective1" value={quoteData.subjective1 || ""} onChange={handleInputChange} placeholder="e.g. Favorable soil report" />
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">Subjectivity 2</label>
              <input type="text" className="luxury-input" id="subjective2" value={quoteData.subjective2 || ""} onChange={handleInputChange} placeholder="..." />
            </div>
            <div className="luxury-form-group">
              <label className="luxury-label">Subjectivity 3</label>
              <input type="text" className="luxury-input" id="subjective3" value={quoteData.subjective3 || ""} onChange={handleInputChange} placeholder="..." />
            </div>
          </div>
        </section>

        {/* Navigation */}
        <div className="luxury-form-actions">
          <small style={{ color: 'var(--color-grey-500)' }}>
            <span style={{ color: 'var(--color-accent)' }}>*</span> Compulsory Fields
          </small>
          <button
            onClick={() => {
              if (!handleNext()) return;
              setCurrentView("quotation");
            }}
            className="btn-luxury-primary"
          >
            Review & Calculate Quotation ➔
          </button>
        </div>
      </div>
    </div>
  );

};


export default AdditionalRiskDetail;
