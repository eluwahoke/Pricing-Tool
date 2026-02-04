// utils/cleanQuoteData.js

/**
 * Cleans quote data before sending to backend
 * Ensures numeric fields are numbers, not objects
 * Ensures string fields from dropdowns are plain strings
 * Preserves dropdown objects for Select components where needed
 */
export const cleanQuoteData = (quoteData) => {
  console.log('🧹 Cleaning quote data before save...');
  
  // Helper to extract numeric value from object or return number
  const extractNumber = (value) => {
    if (value === null || value === undefined || value === '') return 0;
    
    // If it's an object with label/value, extract the number
    if (typeof value === 'object' && value !== null) {
      const numericValue = value.value || value.label || 0;
      const num = Number(numericValue);
      return isNaN(num) ? 0 : num;
    }
    
    // Otherwise just convert to number
    const num = Number(value);
    return isNaN(num) ? 0 : num;
  };
  
  // Helper to extract string value from dropdown objects
  const extractString = (value) => {
    if (value === null || value === undefined) return '';
    
    // If it's an object with label/value, extract the string
    if (typeof value === 'object' && value !== null) {
      return value.value || value.label || '';
    }
    
    return String(value);
  };
  
  // List of fields that should be plain numbers
  const numericFields = [
    'propDamageLimit',
    'businessintLimit',
    'terrorismLimit',
    'tsi',
    'lossLimit',
    'topLocLimit',
    'arcShare',
    'arcLiability',
    'ceedingCommission',
    'brokerage',
    'tax',
    'otherDeductions',
    'discountLoadingFactor',
    'adjustedPremium',
    'calculatedPremium',
    'duration',
    'levelOfCompletion',
    'pdDeductible',
    'biDeductible',
    'tplDeductible',
  ];
  
  // List of fields that should be plain strings (from dropdowns)
  const stringFields = [
    'underwriter',  // NEW - underwriter should be stored as string
  ];
  
  // Create cleaned copy
  const cleaned = { ...quoteData };
  
  // Clean numeric fields
  numericFields.forEach(field => {
    if (cleaned[field] !== undefined) {
      const originalValue = cleaned[field];
      const cleanedValue = extractNumber(originalValue);
      
      if (typeof originalValue === 'object') {
        console.log(`  ⚠️  Converting ${field}: ${JSON.stringify(originalValue)} → ${cleanedValue}`);
      }
      
      cleaned[field] = cleanedValue;
    }
  });
  
  // Clean string fields (from dropdowns)
  stringFields.forEach(field => {
    if (cleaned[field] !== undefined) {
      const originalValue = cleaned[field];
      const cleanedValue = extractString(originalValue);
      
      if (typeof originalValue === 'object') {
        console.log(`  ⚠️  Converting ${field}: ${JSON.stringify(originalValue)} → "${cleanedValue}"`);
      }
      
      cleaned[field] = cleanedValue;
    }
  });
  
  console.log('✅ Quote data cleaned');
  return cleaned;
};