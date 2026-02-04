// utils/normalizeQuote.js

/**
 * Normalizes quote data from database format to application format
 * Handles both flat and nested structures
 * Converts underwriter string back to dropdown format
 */
export const normalizeQuote = (quote) => {
  console.log('🔄 Normalizing quote:', quote.reference_number);
  
  // Get the nested quoteData and premiumCalculations
  const quoteData = quote.quoteData || {};
  const premiumCalculations = quote.premiumCalculations || {};
  
  console.log('📦 Source quoteData:', quoteData);
  console.log('📊 Source premiumCalculations:', premiumCalculations);
  
  // Helper to safely parse numbers
  const safeNumber = (value) => {
    if (value === null || value === undefined || value === '') return 0;
    
    // ✅ CRITICAL FIX: Check if value is an object with label/value
    if (typeof value === 'object' && value !== null) {
      // Extract the numeric value from the object
      const numericValue = value.value || value.label || 0;
      const num = Number(numericValue);
      return isNaN(num) ? 0 : num;
    }
    
    const num = Number(value);
    return isNaN(num) ? 0 : num;
  };
  
  // Helper to extract value from dropdown objects (for Select components)
  const extractValue = (field) => {
    if (!field) return null;
    if (typeof field === 'object' && (field.value || field.label)) {
      return field; // Return the whole object for Select components
    }
    return field;
  };
  
  // Helper to convert string to dropdown format for underwriter
  const extractUnderwriter = (field) => {
    if (!field) return null;
    
    // If already an object, return as is
    if (typeof field === 'object' && field.value) {
      return field;
    }
    
    // If it's a string, convert to dropdown format
    if (typeof field === 'string') {
      return {
        value: field,
        label: field
      };
    }
    
    return null;
  };
  
  // ✅ Extract numeric fields separately
  const propDamageLimit = safeNumber(quoteData.propDamageLimit);
  const businessintLimit = safeNumber(quoteData.businessintLimit);
  const terrorismLimit = safeNumber(quoteData.terrorismLimit);
  const tsi = safeNumber(quoteData.tsi);
  const lossLimit = safeNumber(quoteData.lossLimit);
  const topLocLimit = safeNumber(quoteData.topLocLimit);
  const arcShare = safeNumber(quoteData.arcShare);
  const arcLiability = safeNumber(quoteData.arcLiability);
  const ceedingCommission = safeNumber(quoteData.ceedingCommission);
  const brokerage = safeNumber(quoteData.brokerage);
  const tax = safeNumber(quoteData.tax);
  const otherDeductions = safeNumber(quoteData.otherDeductions);
  const calculatedPremium = safeNumber(premiumCalculations.final_premium);
  const adjustedPremium = safeNumber(quoteData.adjustedPremium);
  const discountLoadingFactor = safeNumber(quoteData.discountLoadingFactor);
  const duration = safeNumber(quoteData.duration);
  const levelOfCompletion = safeNumber(quoteData.levelOfCompletion);
  const pdDeductible = safeNumber(quoteData.pdDeductible);
  const biDeductible = safeNumber(quoteData.biDeductible);
  const tplDeductible = safeNumber(quoteData.tplDeductible);
  
  // Debug: Log what we're extracting
  console.log('🔢 Extracting numeric values:', {
    propDamageLimit: {
      input: quoteData.propDamageLimit,
      output: propDamageLimit
    },
    businessintLimit: {
      input: quoteData.businessintLimit,
      output: businessintLimit
    },
    lossLimit: {
      input: quoteData.lossLimit,
      output: lossLimit
    }
  });
  
  // Build normalized object
  const normalized = {
    // Core identifiers
    id: quote.id,
    referenceNo: quote.reference_number,
    reference_number: quote.reference_number,
    
    // Basic text fields
    underwriter: extractUnderwriter(quoteData.underwriter), // Convert string to dropdown format
    insured: quoteData.insured || '',
    cedant: quoteData.cedant || '',
    broker: quoteData.broker || '',
    comment: quoteData.comment || '',
    
    // Dropdown fields (preserve {value, label} structure)
    regionalOffice: extractValue(quoteData.regionalOffice),
    occupancy: extractValue(quoteData.occupancy),
    security: extractValue(quoteData.security),
    currency: extractValue(quoteData.currency),
    country: extractValue(quoteData.country),
    uwStatus: extractValue(quoteData.uwStatus),
    policyWording: extractValue(quoteData.policyWording),
    boa: extractValue(quoteData.boa),
    reinsuranceType: extractValue(quoteData.reinsuranceType),
    projectLocation: extractValue(quoteData.projectLocation),
    
    // ✅ Numeric fields - now directly assigned
    propDamageLimit,
    businessintLimit,
    terrorismLimit,
    tsi,
    lossLimit,
    topLocLimit,
    arcShare,
    arcLiability,
    ceedingCommission,
    brokerage,
    tax,
    otherDeductions,
    calculatedPremium,
    adjustedPremium,
    discountLoadingFactor,
    duration,
    levelOfCompletion,
    pdDeductible,
    biDeductible,
    tplDeductible,
    
    // Date fields
    startDate: quoteData.startDate ? new Date(quoteData.startDate) : null,
    endDate: quoteData.endDate ? new Date(quoteData.endDate) : null,
    
    // Location
    latitude: quoteData.latitude || '',
    longitude: quoteData.longitude || '',
    city: quoteData.city || '',
    region: quoteData.region || '',
    
    // Risk flags/checkboxes
    warCoverageRequired: quoteData.warCoverageRequired || 'no',
    miningRisk: quoteData.miningRisk || 'no',
    governmentAsset: quoteData.governmentAsset || 'no',
    pastThreats: quoteData.pastThreats || 'no',
    constructionRisk: quoteData.constructionRisk || 'no',
    
    // Subjectivities
    subjective1: quoteData.subjective1 || '',
    subjective2: quoteData.subjective2 || '',
    subjective3: quoteData.subjective3 || '',
    
    // Deductible dropdowns
    pdDeductable: extractValue(quoteData.pdDeductable),
    biDeductable: extractValue(quoteData.biDeductable),
    tplDeductable: extractValue(quoteData.tplDeductable),
    
    // Policy details
    t3i: quoteData.t3i || '',
    
    // Premium selection
    premiumSelection: quoteData.premiumSelection || quoteData.selection || 'original-premium',
    
    // Store full premium calculations
    premiumCalculations: premiumCalculations,
  };
  
  console.log('✅ Normalized result:', {
    underwriter: normalized.underwriter,
    propDamageLimit: normalized.propDamageLimit,
    businessintLimit: normalized.businessintLimit,
    lossLimit: normalized.lossLimit,
    arcShare: normalized.arcShare,
    arcLiability: normalized.arcLiability,
    tsi: normalized.tsi,
  });
  
  return normalized;
};