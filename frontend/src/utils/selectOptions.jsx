// src/utils/selectOptions.js
import axios from 'axios';

const API_BASE = 'http://localhost:8080/api/csv';

// Cache for select options
let selectOptionsCache = {};
let cacheTimestamp = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Event emitter for cache invalidation
const cacheInvalidationCallbacks = new Set();

export const onCacheInvalidated = (callback) => {
  cacheInvalidationCallbacks.add(callback);
  return () => cacheInvalidationCallbacks.delete(callback);
};

const notifyInvalidation = () => {
  cacheInvalidationCallbacks.forEach(callback => callback());
};

export const fetchAllSelectOptions = async (forceRefresh = false) => {
  if (!forceRefresh && cacheTimestamp && Date.now() - cacheTimestamp < CACHE_DURATION) {
    console.log('📦 Using cached select options');
    return selectOptionsCache;
  }

  console.log('🔄 Fetching fresh select options from server...');

  try {
    const response = await axios.get(`${API_BASE}/select-options`);
    const options = response.data;

    const organized = {};
    options.forEach(opt => {
      if (!organized[opt.category]) {
        organized[opt.category] = [];
      }
      if (opt.active) {
        organized[opt.category].push({
          value: opt.value,
          label: opt.label
        });
      }
    });

    selectOptionsCache = organized;
    cacheTimestamp = Date.now();
    
    console.log('✅ Select options loaded:', Object.keys(organized));
    return organized;
  } catch (error) {
    console.error('❌ Error fetching select options:', error);
    return {};
  }
};

export const getOptionsByCategory = async (category, forceRefresh = false) => {
  const allOptions = await fetchAllSelectOptions(forceRefresh);
  const options = allOptions[category] || [];
  console.log(`📦 Getting options for category '${category}':`, options.length, 'items');
  return options;
};

export const clearSelectOptionsCache = () => {
  console.log('🗑️ Clearing select options cache');
  selectOptionsCache = {};
  cacheTimestamp = null;
  notifyInvalidation();
};

export const refreshSelectOptions = async () => {
  console.log('🔄 Force refreshing select options...');
  clearSelectOptionsCache();
  return await fetchAllSelectOptions(true);
};

// ✅ ALL CORRECTED TO MATCH YOUR ACTUAL CATEGORIES:
export const getRegionalOfficeOptions = (forceRefresh = false) => 
  getOptionsByCategory('regionalOffice', forceRefresh);

export const getOccupancyOptions = (forceRefresh = false) => 
  getOptionsByCategory('occupancy', forceRefresh);

export const getSecurityOptions = (forceRefresh = false) => 
  getOptionsByCategory('security', forceRefresh);

export const getUwStatusOptions = (forceRefresh = false) => 
  getOptionsByCategory('uwStatus', forceRefresh);

export const getReinsuranceTypeOptions = (forceRefresh = false) => 
  getOptionsByCategory('reinsuranceType', forceRefresh);

export const getCurrencyOptions = (forceRefresh = false) => 
  getOptionsByCategory('currency', forceRefresh);

export const getBoaOptions = (forceRefresh = false) => 
  getOptionsByCategory('boa', forceRefresh);

// ✅ FIXED: 'apw' not 'policyWording'
export const getPolicyWordingOptions = (forceRefresh = false) => 
  getOptionsByCategory('apw', forceRefresh);

export const getProjectLocationOptions = (forceRefresh = false) => 
  getOptionsByCategory('projectLocation', forceRefresh);

// ✅ FIXED: 'countryRegion' not 'country'
export const getCountryOptions = (forceRefresh = false) => 
  getOptionsByCategory('countryRegion', forceRefresh);

export const getUnderwritersByRegion = async (regionalOffice, forceRefresh = false) => {
  if (!regionalOffice) {
    console.warn('⚠️ No regional office provided for underwriters');
    return [];
  }
  
  try {
    console.log(`🔥 Fetching underwriters for ${regionalOffice}...`);
    const response = await axios.get(`${API_BASE}/underwriters/${regionalOffice.toLowerCase()}`);
    const underwriters = response.data || [];
    console.log(`✅ Loaded ${underwriters.length} underwriters for ${regionalOffice}`);
    return underwriters;
  } catch (error) {
    console.error(`❌ Error fetching underwriters for ${regionalOffice}:`, error);
    return [];
  }
};