// src/hooks/useComprehensiveReferralValidation.jsx
import { useEffect } from "react";
import { toast } from "react-toastify";
import {
  isReferralCountry,
  isNigeriaReferralRegion,
  isReferralOccupancy,
  requiresWarCoverReferral,
  checkSumInsuredReferral,
  needsProportionalReinsurance,
  EXCLUSION_COUNTRIES
} from "../constants/ReferralRules";

// Track which warnings have been shown to avoid duplicates
const shownWarnings = new Set();

/**
 * Comprehensive Referral Validation Hook
 * Monitors all referral conditions and displays appropriate warnings
 * DOES NOT BLOCK the application - only shows toast notifications
 */
export const useComprehensiveReferralValidation = (quoteData) => {
  
  // 1. COUNTRY / TERRITORY REFERRAL
  useEffect(() => {
    const country = quoteData?.country?.label || quoteData?.country;
    if (!country) return;
    
    const warningKey = `country_${country}`;
    if (shownWarnings.has(warningKey)) return;
    
    // Check exclusions first
    const isExcluded = EXCLUSION_COUNTRIES.some(exc => 
      country.toLowerCase().includes(exc.toLowerCase())
    );
    
    if (isExcluded) {
      toast.error(
        `⛔ EXCLUSION: ${country} is on the exclusion list. This risk cannot be underwritten. Please refer to Central Operations.`,
        { 
          autoClose: 8000,
          toastId: warningKey 
        }
      );
      shownWarnings.add(warningKey);
      return;
    }
    
    // Check referral countries
    if (isReferralCountry(country)) {
      toast.warning(
        `⚠️ REFERRAL REQUIRED: ${country} requires prior management approval from Central Operations before binding.`,
        { 
          autoClose: 6000,
          toastId: warningKey 
        }
      );
      shownWarnings.add(warningKey);
    }
  }, [quoteData?.country]);
  
  // 2. NIGERIA SUB-REGION REFERRAL
  useEffect(() => {
    const country = quoteData?.country?.label || quoteData?.country;
    const region = quoteData?.region;
    
    if (isNigeriaReferralRegion(country, region)) {
      toast.warning(
        `⚠️ NIGERIA REGIONAL REFERRAL: Risk located in ${region} state requires referral to Central Operations (separate from excluded states).`,
        { autoClose: 6000 }
      );
    }
  }, [quoteData?.country, quoteData?.region]);
  
  // 3. OCCUPANCY REFERRAL
  useEffect(() => {
    const occupancy = quoteData?.occupancy?.label || quoteData?.occupancy;
    
    if (isReferralOccupancy(occupancy)) {
      toast.warning(
        `⚠️ OCCUPANCY REFERRAL: ${occupancy} requires referral to Central Operations.`,
        { autoClose: 5000 }
      );
    }
  }, [quoteData?.occupancy]);
  
  // 4. MINING RISK REFERRAL
  useEffect(() => {
    if (quoteData.miningRisk === "yes") {
      toast.warning(
        "⚠️ MINING RISK REFERRAL: All mining risks require referral to Central Operations.",
        { autoClose: 5000 }
      );
    }
  }, [quoteData?.miningRisk]);
  
  // 5. GOVERNMENT ASSET REFERRAL
  useEffect(() => {
    if (quoteData.governmentAsset === "yes") {
      toast.warning(
        "⚠️ GOVERNMENT ASSET REFERRAL: 100% government-owned assets require referral to Central Operations.",
        { autoClose: 5000 }
      );
    }
  }, [quoteData?.governmentAsset]);
  
  // 6. PAST THREATS / LOSS HISTORY REFERRAL
  useEffect(() => {
    if (quoteData.pastThreats === "yes") {
      toast.warning(
        "⚠️ LOSS HISTORY REFERRAL: Risks with past incidents (loss, threat, hoax, strike, or employment dispute within 3 years) require referral to Central Operations.",
        { autoClose: 6000 }
      );
    }
  }, [quoteData?.pastThreats]);
  
  // 7. WAR COVER REFERRAL
  useEffect(() => {
    if (requiresWarCoverReferral(quoteData.policyWording, quoteData.warCoverageRequired)) {
      const policy = quoteData.policyWording?.label || quoteData.policyWording;
      toast.warning(
        `⚠️ WAR COVER REFERRAL: War coverage under ${policy} requires referral to Central Operations for pricing adequacy confirmation and war aggregate accumulation checks.`,
        { autoClose: 7000 }
      );
    }
  }, [quoteData?.policyWording, quoteData?.warCoverageRequired]);
  
  // 8. SUM INSURED / LINE SIZE REFERRAL
  useEffect(() => {
    // Use USD-converted values from premium calculations
    const arcLiabilityUSD = quoteData?.arcLiabilityUSD || quoteData?.premiumCalculations?.arc_liability_usd;
    if (!arcLiabilityUSD) return;
    
    const warningKey = `sum_insured_${arcLiabilityUSD}`;
    if (shownWarnings.has(warningKey)) return;
    
    const referralCheck = checkSumInsuredReferral(
      arcLiabilityUSD,  // Use USD value
      quoteData.reinsuranceType?.label || quoteData.reinsuranceType
    );
    
    if (referralCheck) {
      if (referralCheck.severity === 'error') {
        toast.error(
          `⛔ ${referralCheck.message}`,
          { 
            autoClose: 8000,
            toastId: warningKey 
          }
        );
      } else {
        toast.warning(
          `⚠️ LINE SIZE REFERRAL: ${referralCheck.message}`,
          { 
            autoClose: 6000,
            toastId: warningKey 
          }
        );
      }
      shownWarnings.add(warningKey);
    }
  }, [quoteData?.arcLiabilityUSD, quoteData?.premiumCalculations?.arc_liability_usd, quoteData?.reinsuranceType]);
  
  // 9. PROPORTIONAL REINSURANCE REQUIREMENT
  useEffect(() => {
    // Use USD-converted TSI from premium calculations
    const tsiUSD = quoteData?.totalSumInsuredUsd || quoteData?.premiumCalculations?.tsi_usd;
    if (!tsiUSD) return;
    
    const warningKey = `proportional_${tsiUSD}`;
    if (shownWarnings.has(warningKey)) return;
    
    if (needsProportionalReinsurance(tsiUSD)) {  // Use USD value
      const currency = quoteData?.currency?.label || quoteData?.currency || 'USD';
      const tsiLocal = quoteData?.tsi || 0;
      
      toast.warning(
        `⚠️ REINSURANCE STRUCTURE REFERRAL: Total sum insured of ${currency} ${tsiLocal.toLocaleString()} (USD ${tsiUSD.toLocaleString()}) exceeds USD ${(40_000_000).toLocaleString()}. Proportional reinsurance protection is required. Please refer to Central Operations.`,
        { 
          autoClose: 7000,
          toastId: warningKey 
        }
      );
      shownWarnings.add(warningKey);
    }
  }, [quoteData?.totalSumInsuredUsd, quoteData?.premiumCalculations?.tsi_usd, quoteData?.tsi, quoteData?.currency]);
};

/**
 * Standalone function to validate all referral conditions at once
 * Use this when you need to check all conditions before proceeding
 * Returns an array of all triggered referral messages
 */
export const validateAllReferralConditions = (quoteData) => {
  const referrals = [];
  
  // 1. Country/Territory
  const country = quoteData?.country?.label || quoteData?.country;
  if (country) {
    const isExcluded = EXCLUSION_COUNTRIES.some(exc => 
      country.toLowerCase().includes(exc.toLowerCase())
    );
    
    if (isExcluded) {
      referrals.push({
        type: 'EXCLUSION',
        severity: 'error',
        message: `${country} is on the exclusion list. This risk cannot be underwritten.`
      });
    } else if (isReferralCountry(country)) {
      referrals.push({
        type: 'COUNTRY_REFERRAL',
        severity: 'warning',
        message: `${country} requires prior management approval.`
      });
    }
  }
  
  // 2. Nigeria sub-regions
  const region = quoteData?.region;
  if (isNigeriaReferralRegion(country, region)) {
    referrals.push({
      type: 'NIGERIA_REGIONAL_REFERRAL',
      severity: 'warning',
      message: `Risk in ${region} state requires referral.`
    });
  }
  
  // 3. Occupancy
  const occupancy = quoteData?.occupancy?.label || quoteData?.occupancy;
  if (isReferralOccupancy(occupancy)) {
    referrals.push({
      type: 'OCCUPANCY_REFERRAL',
      severity: 'warning',
      message: `${occupancy} requires referral.`
    });
  }
  
  // 4. Mining
  if (quoteData.miningRisk === "yes") {
    referrals.push({
      type: 'MINING_REFERRAL',
      severity: 'warning',
      message: 'All mining risks require referral.'
    });
  }
  
  // 5. Government assets
  if (quoteData.governmentAsset === "yes") {
    referrals.push({
      type: 'GOVERNMENT_ASSET_REFERRAL',
      severity: 'warning',
      message: 'Government-owned assets require referral.'
    });
  }
  
  // 6. Past threats
  if (quoteData.pastThreats === "yes") {
    referrals.push({
      type: 'LOSS_HISTORY_REFERRAL',
      severity: 'warning',
      message: 'Past incidents require referral.'
    });
  }
  
  // 7. War cover
  if (requiresWarCoverReferral(quoteData.policyWording, quoteData.warCoverageRequired)) {
    referrals.push({
      type: 'WAR_COVER_REFERRAL',
      severity: 'warning',
      message: 'War coverage requires referral for pricing confirmation.'
    });
  }
  
  // 8. Sum insured limits
  const arcLiabilityUSD = quoteData.arcLiabilityUSD || quoteData.premiumCalculations?.arc_liability_usd;
  const referralCheck = checkSumInsuredReferral(
    arcLiabilityUSD,  // Use USD value
    quoteData.reinsuranceType?.label || quoteData.reinsuranceType
  );
  if (referralCheck) {
    referrals.push({
      type: referralCheck.type,
      severity: referralCheck.severity || 'warning',
      message: referralCheck.message
    });
  }
  
  // 9. Proportional reinsurance
  const tsiUSD = quoteData.totalSumInsuredUsd || quoteData.premiumCalculations?.tsi_usd;
  if (needsProportionalReinsurance(tsiUSD)) {  // Use USD value
    const currency = quoteData?.currency?.label || quoteData?.currency || 'USD';
    const tsiLocal = quoteData?.tsi || 0;
    
    referrals.push({
      type: 'PROPORTIONAL_REINSURANCE_REQUIRED',
      severity: 'warning',
      message: `Total sum insured of ${currency} ${tsiLocal.toLocaleString()} (USD ${tsiUSD.toLocaleString()}) exceeds USD ${(40_000_000).toLocaleString()}. Proportional reinsurance protection required.`
    });
  }
  
  return referrals;
};