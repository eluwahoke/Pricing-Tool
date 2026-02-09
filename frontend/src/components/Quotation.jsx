import React, { useState, useEffect } from "react";
import axios from "axios";
import { InputNumber } from "primereact/inputnumber";
import { cleanQuoteData } from "../utils/cleanQuoteData";
import API_BASE_URL from '../config/api';
import { 
  useComprehensiveReferralValidation,
  validateAllReferralConditions 
} from "../hooks/useComprehensiveReferralValidation";
import { toast } from "react-toastify";

const Quotation = ({ setCurrentView, quoteData, setQuoteData, currentUser }) => {
  const [premiumCalculations, setPremiumCalculations] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [selectedPremium, setSelectedPremium] = useState("original-premium");
  const [additionalDiscount, setAdditionalDiscount] = useState(0);
  const [discountError, setDiscountError] = useState("");


   // ✅ Determine if editing existing quote
  const isEditingExisting = !!(quoteData.id || quoteData.referenceNo);
  const displayReference = quoteData.referenceNo || quoteData.reference_number || 'New Quote';


  // ✅ Add comprehensive referral validation
  useComprehensiveReferralValidation(quoteData);

  // Compute max additional discount allowed based on deductible discount
  const deductibleDiscount = premiumCalculations?.rate_components?.deductible_discount || 0;
  const maxAdditionalDiscount = Math.max(0, 0.2 - deductibleDiscount);

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setQuoteData((prev) => ({ ...prev, [id]: value }));
  };

  const handleRadioChange = (e) => {
    setSelectedPremium(e.target.value);
    setQuoteData((prev) => ({ ...prev, premiumSelection: e.target.value }));
  };

  const closeQuote = () => {
    resetQuote();
  };

  const handleAdditionalDiscountChange = (e) => {
    let value = parseFloat(e.target.value) || 0;

    if (deductibleDiscount >= 0.2) {
      setDiscountError(
        "Cannot apply additional discount: deductible discount is already 20% or more."
      );
      setAdditionalDiscount(0);
      return;
    }

    if (value > maxAdditionalDiscount * 100) {
      setDiscountError(
        `Total discount cannot exceed 20%. Max allowed additional discount: ${(maxAdditionalDiscount * 100).toFixed(2)}%.`
      );
      return;
    }

    setDiscountError("");
    setAdditionalDiscount(value);
    setQuoteData((prev) => ({ ...prev, discountLoadingFactor: value }));
  };

  const calculatePremium = async () => {
    setIsCalculating(true);
    setMessage("");

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/calculate-premium`,
        quoteData,
        { headers: { "Content-Type": "application/json" } }
      );

      if (response.data.success) {
        setPremiumCalculations(response.data.calculations);

        setQuoteData((prev) => ({
          ...prev,
          premiumCalculations: response.data.calculations,
          calculatedPremium: response.data.calculations.final_premium,
          grossPremium: response.data.calculations.gross_premium,
          netPremium: response.data.calculations.net_premium,
          arcPremium: response.data.calculations.arc_premium,
          arcLiabilityLCU: response.data.calculations.arc_liability_lcu,
          arcLiabilityUSD: response.data.calculations.arc_liability_usd,
          finalRate: response.data.calculations.final_rate_percent,
          totalSumInsured: response.data.calculations.total_sum_insured,
          totalSumInsuredUsd: response.data.calculations.tsi_usd,
          grossPremiumPdBi: response.data.calculations.gross_premium_pd_bi,
          terrorismPremium: response.data.calculations.terrorism_premium,
          adjustedPremium: response.data.calculations.adjusted_premium,
          discountUsd: response.data.calculations.discount_usd,
          rateComponents: response.data.calculations.rate_components,
        }));

        setMessage("Premium calculated successfully!");
      } else {
        setMessage(`Calculation failed: ${response.data.message}`);
      }
    } catch (error) {
      console.error("Error calculating premium:", error);
      setMessage("Failed to calculate premium. Please check your inputs and try again.");
    } finally {
      setIsCalculating(false);
    }
  };

  const recomputePremium = async () => {
    if (!premiumCalculations) return;

    setIsCalculating(true);
    setMessage("");

    try {
      const discountLoadingPercent = parseFloat(quoteData.discountLoadingFactor) || 0;
      const basePremium = premiumCalculations.final_premium || 0;
      const adjustedPremium = basePremium * (1 + discountLoadingPercent / 100);

      setQuoteData((prev) => ({
        ...prev,
        adjustedPremium: adjustedPremium,
        discountLoadingFactor: discountLoadingPercent,
      }));

      setMessage("Adjusted premium updated successfully!");
    } catch (error) {
      console.error("Error recomputing premium:", error);
      setMessage("Failed to recompute adjusted premium.");
    } finally {
      setIsCalculating(false);
    }
  };

// ✅ UPDATED SAVE QUOTE FUNCTION - Handles both CREATE and UPDATE

const saveQuote = async () => {
  setIsSaving(true);
  setMessage("");
  
  try {
    // ✅ STEP 1: Validate all referral conditions
    console.log("🔍 Checking referral conditions before save...");
    const referrals = validateAllReferralConditions(quoteData);
    
    // ✅ STEP 2: Display referral summary if any exist
    if (referrals.length > 0) {
      console.log(`⚠️ Found ${referrals.length} referral condition(s):`, referrals);
      
      const errors = referrals.filter(r => r.severity === 'error');
      const warnings = referrals.filter(r => r.severity === 'warning');
      
      let summaryMessage = `📋 REFERRAL SUMMARY:\n\n`;
      
      if (errors.length > 0) {
        summaryMessage += `❌ EXCLUSIONS (${errors.length}):\n`;
        errors.forEach((err, idx) => {
          summaryMessage += `${idx + 1}. ${err.message}\n`;
        });
        summaryMessage += `\n`;
      }
      
      if (warnings.length > 0) {
        summaryMessage += `⚠️ REFERRALS REQUIRED (${warnings.length}):\n`;
        warnings.forEach((warn, idx) => {
          summaryMessage += `${idx + 1}. ${warn.message}\n`;
        });
      }
      
      summaryMessage += `\n📝 This quote will be saved with referral flags for Central Operations review.`;
      
      toast.info(summaryMessage, {
        autoClose: 10000,
        style: {
          whiteSpace: 'pre-line',
          minWidth: '500px',
          fontSize: '13px',
          lineHeight: '1.5'
        }
      });
      
      console.log("📊 Referral Summary:", {
        total: referrals.length,
        errors: errors.length,
        warnings: warnings.length,
        details: referrals
      });
    } else {
      console.log("✅ No referral conditions detected");
      toast.success("✅ No referral conditions - quote can proceed normally", {
        autoClose: 3000
      });
    }
    
    // ✅ STEP 3: Clean quote data before sending
    console.log("🧹 Cleaning quote data before save...");
    const cleanedQuoteData = cleanQuoteData(quoteData);
    console.log("✅ Cleaned quoteData:", cleanedQuoteData);
    
    // ✅ STEP 4: Determine if this is UPDATE or CREATE
    const isUpdate = !!(quoteData.id || quoteData.referenceNo);
    const quoteId = quoteData.id;
    const referenceNo = quoteData.referenceNo || quoteData.reference_number;
    
    console.log(`📝 Operation type: ${isUpdate ? 'UPDATE' : 'CREATE'}`);
    if (isUpdate) {
      console.log(`   - Quote ID: ${quoteId}`);
      console.log(`   - Reference: ${referenceNo}`);
    }
    
    // ✅ STEP 5: Build complete payload with referral metadata
    const payload = {
      username: currentUser?.username || currentUser?.name || "system",
      regionalOffice: quoteData.regionalOffice?.label || quoteData.regionalOffice || "",
      insured: quoteData.insured || "",
      
      quote_payload: {
        quoteData: {
          ...cleanedQuoteData,
          premiumSelection: selectedPremium,
          selection: selectedPremium,
        },
        premiumCalculations: premiumCalculations,
        selectedPremium: selectedPremium,
        
        referralConditions: {
          hasReferrals: referrals.length > 0,
          referralCount: referrals.length,
          conditions: referrals.map(r => ({
            type: r.type,
            severity: r.severity,
            message: r.message
          })),
          checkedAt: new Date().toISOString(),
          checkedBy: currentUser?.username || "system"
        },
        
        timestamp: new Date().toISOString(),
      }
    };

    console.log("📤 Sending payload to backend:", payload);

    // ✅ STEP 6: Send to backend - UPDATE or CREATE
    let response;
    
    if (isUpdate) {
      // UPDATE existing quote
      console.log(`🔄 Updating existing quote: ${referenceNo}`);
      response = await axios.put(
        `${API_BASE_URL}/api/quotes/ref/${referenceNo}`,
        payload,
        { headers: { "Content-Type": "application/json" } }
      );
    } else {
      // CREATE new quote
      console.log("➕ Creating new quote");
      response = await axios.post(
        `${API_BASE_URL}/api/quotes`,
        payload,
        { headers: { "Content-Type": "application/json" } }
      );
    }

    // ✅ STEP 7: Handle response
    if (response.data.success) {
      const operation = isUpdate ? "updated" : "saved";
      const savedMessage = referrals.length > 0
        ? `✅ Quote ${operation} successfully with ${referrals.length} referral condition(s) flagged for Central Operations review.`
        : `✅ Quote ${operation} successfully!`;
      
      setMessage(savedMessage);
      toast.success(savedMessage, { autoClose: 5000 });
      
      // Update quoteData with response (for new quotes, get the generated reference)
      if (!isUpdate) {
        setQuoteData(prev => ({
          ...prev,
          referenceNo: response.data.reference_number,
          reference_number: response.data.reference_number,
          id: response.data.quote_id,
        }));
      }
      
      console.log(`✅ Quote ${operation}:`, {
        id: response.data.quote_id || quoteId,
        reference: response.data.reference_number || referenceNo,
        referrals: referrals.length,
        operation: isUpdate ? 'UPDATE' : 'CREATE'
      });
    } else {
      const errorMsg = `Save failed: ${response.data.message}`;
      setMessage(errorMsg);
      toast.error(errorMsg);
    }
  } catch (error) {
    console.error("❌ Error saving quote:", error);
    const errorMsg = error.response?.data?.error || "Failed to save quote. Please try again.";
    setMessage(errorMsg);
    toast.error(errorMsg);
  } finally {
    setIsSaving(false);
  }
};

  const generateQuote = () => {
    if (!premiumCalculations) {
      setMessage("Please calculate premium first!");
      return;
    }

    const quoteDocument = {
      reference: quoteData.referenceNo,
      insured: quoteData.insured,
      broker: quoteData.broker,
      cedant: quoteData.cedant,
      underwriter: quoteData.underwriter,
      regionalOffice: quoteData.regionalOffice?.label,
      coverPeriod: {
        from: quoteData.startDate,
        to: quoteData.endDate
      },
      coverageDetails: {
        occupancy: quoteData.occupancy?.label,
        security: quoteData.security?.label,
        location: `${quoteData.country?.label} (${quoteData.latitude}, ${quoteData.longitude})`,
        sumInsured: premiumCalculations.total_sum_insured,
        pdLimit: quoteData.pdLimit,
        biLimit: quoteData.biLimit,
        terrorismLiability: quoteData.terrorismLiabilityLimit
      },
      premiumDetails: {
        rate: `${premiumCalculations.final_rate_percent}%`,
        grossPremium: premiumCalculations.gross_premium,
        netPremium: premiumCalculations.net_premium,
        finalPremium:
          selectedPremium === "adjusted-premium" && quoteData.adjustedPremium
            ? quoteData.adjustedPremium
            : premiumCalculations.final_premium,
        arcLiability: premiumCalculations.arc_liability_usd,
        currency: quoteData.originalCurrency || 'USD'
      },
      terms: {
        deductibles: {
          pd: quoteData.pdDeductible,
          bi: quoteData.biDeductible,
          tpl: quoteData.tplDeductible
        },
        basisOfAcceptance: quoteData.basisOfAcceptance,
        applicablePolicyWording: quoteData.applicablePolicyWording
      },
      subjectivities: [
        quoteData.subjective1,
        quoteData.subjective2,
        quoteData.subjective3
      ].filter(Boolean)
    };

    console.log("Generated Quote Document:", quoteDocument);
    setMessage("Quote generated successfully! Check console for details.");
  };

  const clearQuote = () => {
    if (window.confirm("Are you sure you want to clear this quote? This action cannot be undone.")) {
      setQuoteData({});
      setPremiumCalculations(null);
      setMessage("");
      setCurrentView("landing");
    }
  };

  return (
    <div className="pricing-tool-container">
      <header className="landing-header">
        <img 
          src="/arclogo2.png" 
          alt="ARC Logo" 
          className="arc-logo"
        />       
        
        {/* ✅ UPDATED HEADER - Shows edit status */}
        <div className="quote-header-title">
          <h1>
            {isEditingExisting ? '✏️ Editing Quote' : '➕ New Quote'} - {displayReference}
          </h1>
          {isEditingExisting && (
            <div className="edit-badge">
              ⚠️ Editing existing quote - Save will overwrite
            </div>
          )}
        </div>

        <div>
          <button onClick={() => setCurrentView("landing")} className="btn-back">
            Back to Dashboard
          </button>
          <button onClick={() => setCurrentView("additionalRiskDetail")} className="btn-back">
            Back
          </button>
        </div>
      </header>

      <main className="tool-main">
        <div className="tool-content">
          {/* ✅ Show info banner for existing quotes */}
          {isEditingExisting && (
            <div className="edit-info-banner">
              <span className="banner-icon">ℹ️</span>
              <div className="banner-content">
                <strong>Editing Existing Quote</strong>
                <p className="banner-text">
                  You are editing quote <strong>{displayReference}</strong>. 
                  Clicking "Save Quote" will update and overwrite the existing quote data.
                  Original created date: {quoteData.created_at ? new Date(quoteData.created_at).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            </div>
          )}

          {message && (
            <div className={`message ${message.includes('success') || message.includes('successfully') ? 'success' : 'error'}`}>
              {message}
            </div>
          )}

          {/* Row 6 - Commissions */}
          <div className="form-row-four">
            <div className="form-group">
              <label>Ceeding Commission</label>
              <InputNumber
                id="ceedingCommission"
                value={quoteData.ceedingCommission ?? null}
                onValueChange={(e) =>
                  handleInputChange({
                    target: { id: "ceedingCommission", value: e.value },
                  })
                }
                mode="decimal"
                min={0}
                max={100}
                step={0.1}
                suffix="%"
                useGrouping={false}
                className="form-input w-full"
              />
            </div>

            <div className="form-group">
              <label>Brokerage</label>
              <InputNumber
                id="brokerage"
                value={quoteData.brokerage ?? null}
                onValueChange={(e) =>
                  handleInputChange({
                    target: { id: "brokerage", value: e.value },
                  })
                }
                mode="decimal"
                min={0}
                max={100}
                step={0.1}
                suffix="%"
                useGrouping={false}
                className="form-input w-full"
              />
            </div>

            <div className="form-group">
              <label>Tax</label>
              <InputNumber
                id="tax"
                value={quoteData.tax ?? null}
                onValueChange={(e) =>
                  handleInputChange({
                    target: { id: "tax", value: e.value },
                  })
                }
                mode="decimal"
                min={0}
                max={100}
                step={0.1}
                suffix="%"
                useGrouping={false}
                className="form-input w-full"
              />
            </div>

            <div className="form-group">
              <label>Other Deductions</label>
              <InputNumber
                id="otherDeductions"
                value={quoteData.otherDeductions ?? null}
                onValueChange={(e) =>
                  handleInputChange({
                    target: { id: "otherDeductions", value: e.value },
                  })
                }
                mode="decimal"
                min={0}
                max={100}
                step={0.1}
                suffix="%"
                useGrouping={false}
                className="form-input w-full"
              />
            </div>
          </div>

          {/* Premium Display Section */}
          {premiumCalculations && (
            <div className="form-seperator">
              <h3>Premium Calculation Results</h3>
              <div className="form-row">
                <div className="form-group">
                  <label>Final Premium</label>
                  <input
                    type="text"
                    className="form-input"
                    value={premiumCalculations.final_premium.toLocaleString() || ''}
                    readOnly
                  />
                </div>
              </div>
            </div>
          )}

          {/* Premium Computation */}
          <div className="form-row">
            <div className="form-group">
              <button
                onClick={calculatePremium}
                disabled={isCalculating}
                className="btn-primary"
              >
                {isCalculating ? 'Computing...' : 'Compute Premium'}
              </button>
            </div>

            <div className="form-group">
              <button
                onClick={recomputePremium}
                disabled={isCalculating || !premiumCalculations}
                className="btn-secondary"
              >
                {isCalculating ? 'Recomputing...' : 'Recompute Premium'}
              </button>
            </div>
          </div>

          {premiumCalculations?.rate_components && (
            <div className>
              <h4></h4>
              <div className="form-row">
                <div className="form-group">
                  <label>Discount</label>
                  <input
                    type="text"
                    className="form-input"
                    value={premiumCalculations.rate_components.deductible_discount * 100}
                    readOnly
                  />
                </div>
              </div>
            </div>
          )}

          {/* Adjusted Premium Section */}
          {premiumCalculations && (
            <div className="form-row">
              <div className="form-group">
                <label>Discount / Loading Factor (%)</label>
                <input
                  type="number"
                  className="form-input"
                  id="discountLoadingFactor"
                  value={quoteData.discountLoadingFactor ?? ""}
                  step={1}
                  onChange={(e) => {
                    let value = parseFloat(e.target.value);
                    if (isNaN(value)) {
                      setQuoteData((prev) => ({
                        ...prev,
                        discountLoadingFactor: 0
                      }));
                      return;
                    }

                    const deductibleDiscount =
                      premiumCalculations?.rate_components?.deductible_discount || 0;
                    const deductiblePct = deductibleDiscount * 100;
                    const totalDiscount = deductiblePct + Math.abs(Math.min(0, value));
                    
                    if (value < 0) {
                      if (totalDiscount > 20) {
                        const maxAdditionalDiscount = 20 - deductiblePct;
                        alert(
                          `Total discount cannot exceed 20%.\n\n` +
                          `Current deductible discount: ${deductiblePct.toFixed(2)}%\n` +
                          `Maximum additional discount allowed: ${maxAdditionalDiscount.toFixed(2)}%\n` +
                          `You entered: ${Math.abs(value).toFixed(2)}%`
                        );
                        return;
                      }
                    }

                    setQuoteData((prev) => ({
                      ...prev,
                      discountLoadingFactor: value
                    }));
                  }}
                  placeholder="Negative for discount, positive for loading"
                />
                <small style={{ color: '#666', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                  Use negative values for discounts (max -20% total), positive for loadings (unlimited)
                </small>
              </div>

              <div className="form-group">
                <label>Adjusted Premium</label>
                <input
                  type="number"
                  className="form-input"
                  id="adjustedPremium"
                  value={quoteData.adjustedPremium || ""}
                  onChange={handleInputChange}
                  placeholder="Manual adjustment if needed"
                  disabled
                />
              </div>

              <div className="form-group">
                <label>Comment</label>
                <input
                  type="text"
                  className="form-input"
                  id="comment"
                  value={quoteData.comment || ""}
                  onChange={handleInputChange}
                  placeholder="Add any comments about this quote"
                  required
                />
              </div>
            </div>
          )}

          {/* Premium Selection */}
          {premiumCalculations && (
            <div className="form-row">
              <div className="form-group">
                <label>Premium Selection</label>
                <div className="checkbox-group">
                  <label>
                    <input
                      type="radio"
                      name="premium"
                      value="original-premium"
                      checked={selectedPremium === "original-premium"}
                      onChange={handleRadioChange}
                    />
                    Original Premium ({premiumCalculations.final_premium?.toLocaleString()})
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="premium"
                      value="adjusted-premium"
                      checked={selectedPremium === "adjusted-premium"}
                      onChange={handleRadioChange}
                      disabled={!quoteData.adjustedPremium}
                    />
                    Adjusted Premium ({quoteData.adjustedPremium?.toLocaleString() || 'Not set'})
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="form-row">
            <div className="form-group">
              <button
                type="button"
                onClick={() => setCurrentView("pdf-preview")}
                disabled={!quoteData.premiumCalculations}
                className="generate-quote"
              >
                Preview PDF
              </button>
            </div>

            <div className="form-group">
              <button
                className="clear-quote"
                onClick={clearQuote}
              >
                Clear Quote
              </button>
            </div>



            <div className="form-group">
              <button
                onClick={saveQuote}
                disabled={isSaving || !premiumCalculations}
                className={`btn-primary ${isEditingExisting ? 'btn-update' : ''}`}
              >
                {isSaving 
                  ? (isEditingExisting ? 'Updating...' : 'Saving...') 
                  : (isEditingExisting ? '💾 Update Quote' : '💾 Save New Quote')
                }
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Quotation;