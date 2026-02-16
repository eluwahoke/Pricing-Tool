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
    <div className="luxury-form-container">
      {/* Luxury Form Header */}
      <header className="luxury-form-header">
        <div className="form-header-left">
          <div className="form-header-icon-wrapper">
            <span>🧮</span>
          </div>
          <div className="form-header-title-group">
            <h1 className="form-header-title">Premium Quotation</h1>
            <span className="form-header-subtitle">Step 4 of 4: Financial Summary & Finalization</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {isEditingExisting && (
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '5px 12px', borderRadius: '20px', fontSize: '11px', border: '1px solid var(--color-secondary)' }}>
              <span style={{ color: 'var(--color-secondary)', marginRight: '5px' }}>✏️</span>
              EDITING: {displayReference}
            </div>
          )}
          <button onClick={() => setCurrentView("home")} className="btn-luxury-secondary" style={{ border: '1px solid rgba(255,255,255,0.3)' }}>
            Home
          </button>
          <button onClick={() => setCurrentView("landing")} className="btn-luxury-secondary" style={{ border: '1px solid rgba(255,255,255,0.3)' }}>
            Dashboard
          </button>
          <button onClick={() => setCurrentView("additionalRiskDetail")} className="btn-luxury-secondary" style={{ border: '1px solid rgba(255,255,255,0.3)', color: '#fff' }}>
            Back to Step 3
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
          <div className="step-item completed">
            <div className="step-dot">✓</div>
            <span className="step-label">Additional</span>
          </div>
          <div className="step-item active">
            <div className="step-dot">4</div>
            <span className="step-label">Quotation</span>
          </div>
        </div>


        <div className="quotation-content">
          {message && (
            <div className={`message-banner ${message.includes('success') || message.includes('successfully') ? 'success' : 'error'}`}
              style={{ padding: '15px', borderRadius: '8px', marginBottom: '25px', display: 'flex', alignItems: 'center', gap: '10px', background: message.includes('success') ? 'rgba(40, 167, 69, 0.1)' : 'rgba(220, 53, 69, 0.1)', color: message.includes('success') ? '#28a745' : '#dc3545', border: `1px solid ${message.includes('success') ? '#28a745' : '#dc3545'}` }}>
              <span>{message.includes('success') ? '✅' : '❌'}</span>
              <span>{message}</span>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginBottom: '40px' }}>
            {/* Left Column - Financial Dedusections & Commission */}
            <section>
              <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
                Deductions & Commissions
              </h2>

              <div className="luxury-form-row">
                <div className="luxury-form-group">
                  <label className="luxury-label">Cedant Commission</label>
                  <InputNumber
                    value={quoteData.ceedingCommission ?? null}
                    onValueChange={(e) => handleInputChange({ target: { id: "ceedingCommission", value: e.value } })}
                    mode="decimal" suffix="%" min={0} max={100} inputClassName="luxury-input"
                  />
                </div>
                <div className="luxury-form-group">
                  <label className="luxury-label">Brokerage</label>
                  <InputNumber
                    value={quoteData.brokerage ?? null}
                    onValueChange={(e) => handleInputChange({ target: { id: "brokerage", value: e.value } })}
                    mode="decimal" suffix="%" min={0} max={100} inputClassName="luxury-input"
                  />
                </div>
              </div>

              <div className="luxury-form-row">
                <div className="luxury-form-group">
                  <label className="luxury-label">Tax</label>
                  <InputNumber
                    value={quoteData.tax ?? null}
                    onValueChange={(e) => handleInputChange({ target: { id: "tax", value: e.value } })}
                    mode="decimal" suffix="%" min={0} max={100} inputClassName="luxury-input"
                  />
                </div>
                <div className="luxury-form-group">
                  <label className="luxury-label">Other Deductions</label>
                  <InputNumber
                    value={quoteData.otherDeductions ?? null}
                    onValueChange={(e) => handleInputChange({ target: { id: "otherDeductions", value: e.value } })}
                    mode="decimal" suffix="%" min={0} max={100} inputClassName="luxury-input"
                  />
                </div>
              </div>

              <div style={{ marginTop: '30px', display: 'flex', gap: '15px' }}>
                <button
                  onClick={calculatePremium}
                  disabled={isCalculating}
                  className="btn-luxury-primary"
                  style={{ flex: 1, padding: '15px' }}
                >
                  {isCalculating ? '🧮 Calculating...' : 'Calculate Premium Results'}
                </button>
                <button
                  onClick={recomputePremium}
                  disabled={isCalculating || !premiumCalculations}
                  className="btn-luxury-gold"
                  style={{ flex: 1, padding: '15px' }}
                >
                  {isCalculating ? '⏳ Updating...' : 'Update Adjustment'}
                </button>
              </div>
            </section>

            {/* Right Column - Results Display */}
            <section>
              <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
                Financial Summary (USD)
              </h2>

              <div style={{ background: 'var(--bg-navy)', padding: '25px', borderRadius: '15px', color: '#fff', boxShadow: 'var(--shadow-lg)', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: '-20px', right: '-20px', fontSize: '100px', opacity: 0.1 }}>📊</div>

                {!premiumCalculations ? (
                  <div style={{ textAlign: 'center', padding: '20px', border: '1px dashed rgba(255,255,255,0.3)', borderRadius: '10px' }}>
                    <p style={{ margin: 0, opacity: 0.7 }}>Awaiting premium calculation...</p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '15px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}>
                      <span style={{ opacity: 0.7 }}>Gross Premium</span>
                      <span style={{ fontWeight: 'bold' }}>{premiumCalculations.gross_premium.toLocaleString()}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}>
                      <span style={{ opacity: 0.7 }}>Net Premium</span>
                      <span style={{ fontWeight: 'bold' }}>{premiumCalculations.net_premium.toLocaleString()}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}>
                      <span style={{ opacity: 0.7 }}>ARC Liability</span>
                      <span style={{ fontWeight: 'bold' }}>{premiumCalculations.arc_liability_usd.toLocaleString()}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', background: 'rgba(255,255,255,0.1)', padding: '12px', borderRadius: '8px' }}>
                      <span style={{ fontWeight: 'bold', color: 'var(--color-secondary)' }}>FINAL PREMIUM</span>
                      <span style={{ fontWeight: 'bold', fontSize: '20px', color: 'var(--color-secondary)' }}>
                        ${premiumCalculations.final_premium.toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {premiumCalculations && (
                <div style={{ marginTop: '25px' }}>
                  <div className="luxury-form-group">
                    <label className="luxury-label">Discount / Loading Factor (%)</label>
                    <input
                      type="number"
                      className="luxury-input"
                      value={quoteData.discountLoadingFactor ?? ""}
                      onChange={(e) => {
                        let value = parseFloat(e.target.value) || 0;
                        setQuoteData(prev => ({ ...prev, discountLoadingFactor: value }));
                      }}
                      placeholder="Negative for discount, positive for loading"
                    />
                    <small style={{ color: '#888', fontStyle: 'italic', display: 'block', marginTop: '5px' }}>
                      * Max cumulative discount: 20%
                    </small>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Comment & Final Selection Section */}
          <section style={{ background: 'var(--bg-glass)', padding: '25px', borderRadius: '15px', border: '1px solid var(--border-light)', marginBottom: '30px' }}>
            <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', borderBottom: '2px solid var(--border-light)', paddingBottom: '10px', marginBottom: '20px' }}>
              Final Verification & Remarks
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
              <div className="luxury-form-group">
                <label className="luxury-label">Internal Remarks / Comments</label>
                <textarea
                  className="luxury-input"
                  style={{ minHeight: '100px', padding: '12px' }}
                  id="comment"
                  value={quoteData.comment || ""}
                  onChange={handleInputChange}
                  placeholder="Enter any additional context for this quotation..."
                />
              </div>

              <div className="luxury-form-group">
                <label className="luxury-label">Premium Output Selection</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '10px', background: selectedPremium === 'original-premium' ? 'rgba(33,35,73,0.05)' : 'transparent', borderRadius: '8px', border: `1px solid ${selectedPremium === 'original-premium' ? 'var(--color-primary)' : 'var(--border-light)'}` }}>
                    <input
                      type="radio"
                      name="premium"
                      value="original-premium"
                      checked={selectedPremium === "original-premium"}
                      onChange={handleRadioChange}
                      style={{ width: '18px', height: '18px' }}
                    />
                    <div>
                      <div style={{ fontWeight: 'bold', color: 'var(--color-primary)' }}>Original Premium</div>
                      <div style={{ fontSize: '12px', opacity: 0.7 }}>As calculated by the standard algorithm</div>
                    </div>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '10px', opacity: !quoteData.adjustedPremium ? 0.5 : 1, background: selectedPremium === 'adjusted-premium' ? 'rgba(33,35,73,0.05)' : 'transparent', borderRadius: '8px', border: `1px solid ${selectedPremium === 'adjusted-premium' ? 'var(--color-primary)' : 'var(--border-light)'}` }}>
                    <input
                      type="radio"
                      name="premium"
                      value="adjusted-premium"
                      checked={selectedPremium === "adjusted-premium"}
                      onChange={handleRadioChange}
                      disabled={!quoteData.adjustedPremium}
                      style={{ width: '18px', height: '18px' }}
                    />
                    <div>
                      <div style={{ fontWeight: 'bold', color: 'var(--color-primary)' }}>Adjusted Premium</div>
                      <div style={{ fontSize: '12px', opacity: 0.7 }}>Including manual overrides and factors</div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </section>

          {/* Final Actions */}
          <div className="luxury-form-actions" style={{ padding: '30px', background: 'var(--bg-navy)', borderRadius: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '15px' }}>
              <button
                type="button"
                onClick={() => setCurrentView("pdf-preview")}
                disabled={!quoteData.premiumCalculations}
                className="btn-luxury-secondary"
                style={{ color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}
              >
                📄 Preview Official PDF
              </button>
              <button
                className="btn-luxury-secondary"
                style={{ color: 'var(--color-accent)', border: '1px solid var(--color-accent)' }}
                onClick={clearQuote}
              >
                🗑️ Discard Changes
              </button>
            </div>

            <button
              onClick={saveQuote}
              disabled={isSaving || !premiumCalculations}
              className="btn-luxury-gold"
              style={{ padding: '15px 40px', fontSize: '16px', fontWeight: 'bold' }}
            >
              {isSaving
                ? (isEditingExisting ? '🔄 Updating...' : '💾 Saving...')
                : (isEditingExisting ? '💾 Update Final Quotation' : '💾 Register New Quote')
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};



export default Quotation;
