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

  if (loadingOptions) {
    return (
      <div className="pricing-tool-container">
        <header className="landing-header">
          <div className="logo-container">
            <img src="/arclogo2.png" alt="ARC Logo" className="arc-logo" />
          </div>
          <h1>Additional Risk Details</h1>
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
        <h1>Additional Risk Details</h1>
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
          <button onClick={() => setCurrentView("riskDetails")} className="btn-back">
            Back
          </button>
        </div>
      </header>

      <main className="tool-main">
        <div className="tool-content">

          {/* Row 1.5 */}
          <div className="form-row">
            <label>Construction Risk</label>
            <div id="construction-risk">
              <input
                type="radio"
                name="constructionRisk"
                value="yes"
                checked={quoteData.constructionRisk === "yes"}
                onChange={handleInputChange}
                id="constructionRisk"
              />
              <label>Yes </label> 
            
              <input
                type="radio"
                name="constructionRisk"
                value="no"
                checked={quoteData.constructionRisk === "no"}
                onChange={handleInputChange}
                id="constructionRisk"
              />
              <label>No</label>
            </div>
          </div>

          {/* Row 2 */}
          <div className="form-row">
            <div className="form-group">
              <label>Duration (Months)</label>
              <input
                type="number"
                className="form-input"
                id="duration"
                value={quoteData.duration || ""}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label>Level of Completion</label>
              <InputNumber
                id="levelOfCompletion"
                value={quoteData.levelOfCompletion ?? null}
                onValueChange={(e) =>
                  handleInputChange({
                    target: { id: "levelOfCompletion", value: e.value },
                  })
                }
                mode="decimal"
                min={0}
                max={100}
                step={0.1}
                suffix="%"
                useGrouping={true}
                className="form-input w-full"
              />
            </div>

            <div className="form-group">
              <label>Project Location</label>
              <Select
                options={projectLocationOptions}
                value={quoteData.projectLocation}
                onChange={(opt) => handleSelectChange("projectLocation", opt)}
                placeholder="Select Location"
                isLoading={loadingOptions}
                noOptionsMessage={() => "No options found - check CSV file"}
              />
              {projectLocationOptions.length === 0 && !loadingOptions && (
                <small style={{ color: 'red', fontSize: '12px', display: 'block', marginTop: '4px' }}>
                  ⚠️ No project location options found. Please add them in Admin Dashboard.
                </small>
              )}
            </div>
          </div>

          {/* Row 5 */}
          <div className="form-row">
            <div className="form-group">
              <label>
                Country <span style={{ color: "red" }}>*</span>
              </label>
              <Select
                value={quoteData.country}
                options={countryOptions}
                onChange={(opt) => handleSelectChange("country", opt)}
                className={errors.country ? "input-error" : ""}
                menuPortalTarget={document.body}
                styles={{
                  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                }}
                placeholder="Select Country"
                isLoading={loadingOptions}
                noOptionsMessage={() => "No options found - check CSV file"}
              />
              {countryOptions.length === 0 && !loadingOptions && (
                <small style={{ color: 'red', fontSize: '12px', display: 'block', marginTop: '4px' }}>
                  ⚠️ No country options found. Please add them in Admin Dashboard.
                </small>
              )}

              <div className="map-section" style={{ width: 420, marginLeft: 220 }}>
                <label>Map preview</label>
                <LeafletMap
                  lat={quoteData.latitude}
                  lon={quoteData.longitude}
                  height={320}
                  onLocationSelected={(newLat, newLon) => {
                    setQuoteData(prev => ({
                      ...prev,
                      latitude: newLat,
                      longitude: newLon,
                    }));
                  }}
                />

                <div style={{ marginTop: 8 }}>
                  {rgLoading ? (
                    <small>Resolving location...</small>
                  ) : rgResult ? (
                    <small>
                      {rgResult.countryLabel ? (
                        <>
                          {rgResult.countryLabel}
                          {rgResult.city ? ` • ${rgResult.city}` : ""}{" "}
                        </>
                      ) : (
                        "No country detected for these coordinates."
                      )}
                    </small>
                  ) : (
                    <small>Enter coordinates to auto-locate</small>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setQuoteData(prev => ({
                      ...prev,
                      country: null,
                      city: "",
                      region: "",
                      latitude: null,
                      longitude: null
                    }));
                    toast.info("Map inputs cleared.");
                  }}
                  className="btn-secondary"
                  style={{ marginTop: 8 }}
                >
                  ✕ Clear Map Inputs
                </button>
              </div>
            </div>

            {/* Lat / Lon / Map card */}
            <div className="form-row">
              <div style={{ flex: 1 }}>
                <div className="form-group">
                  <label>Latitude (decimal)<span style={{ color: "red" }}>*</span></label>
                  <InputNumber
                    id="latitude"
                    value={quoteData.latitude ?? null}
                    onValueChange={(e) =>
                      setQuoteData(prev => ({
                        ...prev,
                        latitude: Number.isFinite(e.value) ? e.value : null
                      }))
                    }
                    mode="decimal"
                    min={-90}
                    max={90}
                    step={0.000001}
                    suffix="°"
                    useGrouping={false}
                    className={errors.latitude ? "input-error" : "form-input"}
                  />
                </div>

                <div className="form-group">
                  <label>Longitude (decimal)<span style={{ color: "red" }}>*</span></label>
                  <InputNumber
                    id="longitude"
                    value={quoteData.longitude ?? null}
                    onValueChange={(e) =>
                      setQuoteData(prev => ({
                        ...prev,
                        longitude: Number.isFinite(e.value) ? e.value : null
                      }))
                    }
                    mode="decimal"
                    min={-180}
                    max={180}
                    step={0.000001}
                    suffix="°"
                    useGrouping={false}
                    className={errors.longitude ? "input-error" : "form-input"}
                  />
                </div>

                <div className="form-group">
                  <label>City</label>
                  <input
                    type="text"
                    className="form-input"
                    id="city"
                    value={quoteData.city || ""}
                    onChange={(e) => setQuoteData(prev => ({ ...prev, city: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label>Region</label>
                  <input
                    type="text"
                    className="form-input"
                    id="region"
                    value={quoteData.region || ""}
                    onChange={(e) => setQuoteData(prev => ({ ...prev, region: e.target.value }))}
                  />
                </div>
              </div> 
            </div>   
          </div>

          {/* Subjectives */}
          <div className="form-row subjectives">
            <div className="form-group">
              <label>Subjectives</label>
              <input
                type="text"
                className="form-input"
                id="subjective1"
                value={quoteData.subjective1 || ""}
                onChange={handleInputChange}
              />
            </div>
            <div className="form-group">
              <input
                type="text"
                className="form-input"
                id="subjective2"
                value={quoteData.subjective2 || ""}
                onChange={handleInputChange}
              />
            </div>
            <div className="form-group">
              <input
                type="text"
                className="form-input"
                id="subjective3"
                value={quoteData.subjective3 || ""}
                onChange={handleInputChange}
              />
            </div>
          </div>

          {/* Deductibles */}
          <div className="form-seperator">
            <p>Deductibles</p>
            <div className="form-row">
              <div className="form-group">
                <label>
                  PD Deductible <span style={{ color: "red" }}>*</span>
                </label>
                <InputNumber
                  id="pdDeductible"
                  value={quoteData.pdDeductible ?? null}
                  onValueChange={(e) =>
                    handleInputChange({
                      target: { id: "pdDeductible", value: e.value },
                    })
                  }
                  mode="decimal"
                  useGrouping={true}
                  min={0}
                  step={1000}
                  className={errors.pdDeductible ? "input-error" : "form-input"}
                />
              </div>

              <div className="form-group">
                <label>BI Deductible (Days) </label>
                <InputNumber
                  id="biDeductible"
                  value={quoteData.biDeductible ?? null}
                  onValueChange={(e) =>
                    handleInputChange({
                      target: { id: "biDeductible", value: e.value },
                    })
                  }
                  mode="decimal"
                  
                  min={0}
                  step={1000}
                  className={"form-input"}
                  
                />
              </div>

              <div className="form-group">
                <label>TPL Deductible</label>
                  <InputNumber
                    id="tplDeductible"
                    value={quoteData.tplDeductible ?? null}
                    onValueChange={(e) =>
                      handleInputChange({
                        target: { id: "tplDeductible", value: e.value },
                      })
                    }
                    mode="decimal"
                    useGrouping={true}
                    min={0}
                    step={1000}
                    className={"form-input"}
                  />
              </div>
            </div>
          </div>

          {/* Navigation */}
          <button
            onClick={() => {
              if (!handleNext()) return;
              setCurrentView("quotation");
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

export default AdditionalRiskDetail;