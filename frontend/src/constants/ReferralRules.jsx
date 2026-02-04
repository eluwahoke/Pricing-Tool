// src/constants/ReferralRules.js

/**
 * Comprehensive Referral Rules for Central Operations
 * These rules trigger warnings but do NOT block the application
 */

// 1. REFERRAL BY COUNTRY / TERRITORY
export const REFERRAL_COUNTRIES = [
  "Burkina Faso",
  "Central African Republic",
  "Democratic Republic of the Congo",
  "Libya",
  "Mali",
  "South Sudan",
  "Chad",
  "Guinea Bissau",
  "Namibia",
  "Eswatini",
  "Algeria",
  "Tunisia",
  "Egypt",
  "Mozambique",
  "Niger",
  "Ethiopia - Tigray / Amhara",  // Only areas under State of Emergency
  "Ethiopia - Oromia / Afar",    // Only areas under State of Emergency
];

// 2. REFERRAL BY SUB-REGION (Nigeria-specific states)
export const NIGERIA_REFERRAL_STATES = [
  "katsina",
  "kaduna",
  "kano",
  "jigawa",
  "niger",
  "bauchi",
  "gombe",
  "benue",
  "nasarawa",
  "taraba",
  "plateau"
];

// 3. REFERRAL BY RISK TYPE / OCCUPANCY
export const REFERRAL_OCCUPANCIES = [
  "Shopping Malls",
  "Religious Buildings",
  "Mining",  // All mining risks
];

// 4. REFERRAL BY GOVERNMENT OWNERSHIP
export const GOVERNMENT_ASSET_REFERRAL = true;

// 5. REFERRAL BY LOSS HISTORY
export const PAST_INCIDENTS_REFERRAL = true;

// 6. REFERRAL BY WAR / POLITICAL VIOLENCE COVER
export const WAR_COVER_REFERRAL_POLICIES = [
  "AFB 1-7",
  "AFB 1-8",
  "Hiscox 1-5"
];

// 7. REFERRAL BY SUM INSURED / LINE SIZE (in USD)
export const REFERRAL_LIMITS = {
  FACULTATIVE_MAX: 30_000_000,      // Africa Re share > $30M requires referral
  TREATY_REFERRAL: 6_000_000,       // Treaty > $6M requires referral
  TREATY_MAX: 10_000_000,           // Treaty > $10M not allowed
  PROPORTIONAL_PROTECTION: 40_000_000  // Risk > $40M requires proportional reinsurance
};

// EXCLUSION LIST (These stop the application)
export const EXCLUSION_COUNTRIES = [
  "Nigeria - Borno / Adamawa",
  "Nigeria - Yobe"
];

/**
 * Helper function to check if a country matches referral criteria
 */
export const isReferralCountry = (countryLabel) => {
  if (!countryLabel) return false;
  return REFERRAL_COUNTRIES.some(ref => 
    countryLabel.toLowerCase().includes(ref.toLowerCase())
  );
};

/**
 * Helper function to check if location is in Nigeria referral states
 */
export const isNigeriaReferralRegion = (countryLabel, region) => {
  if (!countryLabel || !region) return false;
  
  const isNigeria = countryLabel.toLowerCase().includes("nigeria");
  if (!isNigeria) return false;
  
  const regionLower = region.toLowerCase();
  return NIGERIA_REFERRAL_STATES.some(state => 
    regionLower.includes(state)
  );
};

/**
 * Helper function to check if occupancy requires referral
 */
export const isReferralOccupancy = (occupancyLabel) => {
  if (!occupancyLabel) return false;
  return REFERRAL_OCCUPANCIES.some(ref => 
    occupancyLabel.toLowerCase().includes(ref.toLowerCase())
  );
};

/**
 * Helper function to check if war cover requires referral
 */
export const requiresWarCoverReferral = (policyWording, warCoverageRequired) => {
  if (!policyWording || warCoverageRequired !== "yes") return false;
  
  const policyLabel = typeof policyWording === 'object' 
    ? policyWording.label 
    : policyWording;
  
  return WAR_COVER_REFERRAL_POLICIES.some(policy => 
    policyLabel.includes(policy)
  );
};

/**
 * Helper function to check sum insured limits
 * @param {number} arcLiabilityUSD - ARC Liability already converted to USD
 * @param {string} reinsuranceType - Type of reinsurance
 */
export const checkSumInsuredReferral = (arcLiabilityUSD, reinsuranceType) => {
  if (!arcLiabilityUSD) return null;
  
  const liability = typeof arcLiabilityUSD === 'number' ? arcLiabilityUSD : parseFloat(arcLiabilityUSD);
  
  if (reinsuranceType?.toLowerCase().includes('facultative')) {
    if (liability > REFERRAL_LIMITS.FACULTATIVE_MAX) {
      return {
        type: 'FACULTATIVE_LIMIT_EXCEEDED',
        message: `Facultative risk with Africa Re share of USD ${liability.toLocaleString()} exceeds the USD ${REFERRAL_LIMITS.FACULTATIVE_MAX.toLocaleString()} referral threshold.`
      };
    }
  } else if (reinsuranceType?.toLowerCase().includes('treaty')) {
    if (liability > REFERRAL_LIMITS.TREATY_MAX) {
      return {
        type: 'TREATY_NOT_ALLOWED',
        message: `Treaty acceptance with Africa Re share of USD ${liability.toLocaleString()} exceeds the maximum allowed limit of USD ${REFERRAL_LIMITS.TREATY_MAX.toLocaleString()}. This is NOT allowed.`,
        severity: 'error'
      };
    } else if (liability > REFERRAL_LIMITS.TREATY_REFERRAL) {
      return {
        type: 'TREATY_REFERRAL_REQUIRED',
        message: `Treaty acceptance with Africa Re share of USD ${liability.toLocaleString()} exceeds the USD ${REFERRAL_LIMITS.TREATY_REFERRAL.toLocaleString()} referral threshold.`
      };
    }
  }
  
  return null;
};

/**
 * Helper function to check if proportional reinsurance is needed
 * @param {number} tsiUSD - Total Sum Insured already converted to USD
 */
export const needsProportionalReinsurance = (tsiUSD) => {
  if (!tsiUSD) return false;
  
  const totalSumInsuredUSD = typeof tsiUSD === 'number' ? tsiUSD : parseFloat(tsiUSD);
  return totalSumInsuredUSD > REFERRAL_LIMITS.PROPORTIONAL_PROTECTION;
};