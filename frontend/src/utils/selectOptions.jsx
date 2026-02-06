// src/utils/selectOptions.js
/**
 * Select Options Utility
 * Centralized utility for fetching dropdown options from the backend
 * with caching and environment variable support
 */

import axios from 'axios';
import API_BASE_URL from '../config/api';

// Cache for select options (in-memory)
const optionsCache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Cache invalidation listeners
const cacheInvalidationListeners = [];

/**
 * Register a callback to be called when cache is invalidated
 */
export const onCacheInvalidated = (callback) => {
  cacheInvalidationListeners.push(callback);
  return () => {
    const index = cacheInvalidationListeners.indexOf(callback);
    if (index > -1) {
      cacheInvalidationListeners.splice(index, 1);
    }
  };
};

/**
 * Invalidate all cached options
 */
export const invalidateCache = () => {
  optionsCache.clear();
  cacheInvalidationListeners.forEach(callback => callback());
};

/**
 * Get options for a specific category
 */
export const getOptionsByCategory = async (category, forceRefresh = false) => {
  const allOptions = await fetchAllSelectOptions(forceRefresh);
  return allOptions[category] || [];
};

/**
 * Clear the cache (useful after admin updates)
 */
export const clearSelectOptionsCache = () => {
  console.log('🗑️ Clearing select options cache');
  invalidateCache();
};

/**
 * Refresh all select options from the server
 */
export const refreshSelectOptions = async () => {
  invalidateCache();
};

/**
 * Generic function to fetch select options by category
 */
const fetchOptions = async (category, forceRefresh = false) => {
  const cacheKey = `select-options-${category}`;
  const now = Date.now();

  // Check cache first (unless force refresh)
  if (!forceRefresh && optionsCache.has(cacheKey)) {
    const cached = optionsCache.get(cacheKey);
    if (now - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }
  }

  try {
    const response = await axios.get(`${API_BASE_URL}/api/csv/select-options/${category}`);
    const options = response.data.map(item => ({
      value: item.value,
      label: item.label
    }));

    // Cache the result
    optionsCache.set(cacheKey, {
      data: options,
      timestamp: now
    });

    return options;
  } catch (error) {
    console.error(`Error fetching ${category} options:`, error);
    return [];
  }
};

/**
 * Fetch underwriters by regional office
 * ✅ FIXED: Now uses path parameter format /api/csv/underwriters/{regionalOffice}
 */
export const getUnderwritersByRegion = async (regionalOffice, forceRefresh = false) => {
  if (!regionalOffice) {
    console.warn('⚠️ No regional office provided');
    return [];
  }

  const cacheKey = `underwriters-${regionalOffice}`;
  const now = Date.now();

  // Check cache
  if (!forceRefresh && optionsCache.has(cacheKey)) {
    const cached = optionsCache.get(cacheKey);
    if (now - cached.timestamp < CACHE_DURATION) {
      console.log(`📦 Using cached underwriters for ${regionalOffice}`);
      return cached.data;
    }
  }

  try {
    console.log(`🔍 Fetching underwriters for region: ${regionalOffice}`);
    
    // ✅ FIXED: Use path parameter, not query parameter
    // OLD (WRONG): axios.get(`${API_BASE_URL}/api/csv/underwriters`, { params: { regional_office: regionalOffice } })
    // NEW (CORRECT): axios.get(`${API_BASE_URL}/api/csv/underwriters/${regionalOffice}`)
    const response = await axios.get(`${API_BASE_URL}/api/csv/underwriters/${regionalOffice}`);
    
    console.log(`✅ Raw response for ${regionalOffice}:`, response.data);

    // Transform to react-select format
    const options = response.data.map(uw => ({
      value: uw.name,
      label: uw.name,
      regionalOffice: uw.regionalOffice
    }));

    console.log(`✅ Transformed ${options.length} underwriters for ${regionalOffice}`);

    // Cache the result
    optionsCache.set(cacheKey, {
      data: options,
      timestamp: now
    });

    return options;
  } catch (error) {
    console.error(`❌ Error fetching underwriters for ${regionalOffice}:`, error);
    console.error('Error details:', error.response?.data || error.message);
    return [];
  }
};

// Specific option fetchers
export const getOccupancyOptions = (forceRefresh) => fetchOptions('occupancy', forceRefresh);
export const getSecurityOptions = (forceRefresh) => fetchOptions('security', forceRefresh);
export const getUwStatusOptions = (forceRefresh) => fetchOptions('uw_status', forceRefresh);
export const getCurrencyOptions = (forceRefresh) => fetchOptions('currency', forceRefresh);
export const getRegionalOfficeOptions = (forceRefresh) => fetchOptions('regional_office', forceRefresh);
export const getPolicyWordingOptions = (forceRefresh) => fetchOptions('policy_wording', forceRefresh);
export const getBoaOptions = (forceRefresh) => fetchOptions('boa', forceRefresh);
export const getCountryOptions = (forceRefresh) => fetchOptions('country', forceRefresh);
export const getProjectLocationOptions = (forceRefresh) => fetchOptions('project_location', forceRefresh);
export const getDeductibleOptions = (forceRefresh) => fetchOptions('deductible', forceRefresh);

/**
 * Get all select options at once (useful for admin)
 */
export const getAllSelectOptions = async (forceRefresh = false) => {
  const cacheKey = 'all-select-options';
  const now = Date.now();

  if (!forceRefresh && optionsCache.has(cacheKey)) {
    const cached = optionsCache.get(cacheKey);
    if (now - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }
  }

  try {
    const response = await axios.get(`${API_BASE_URL}/api/csv/select-options`);
    
    // Cache the result
    optionsCache.set(cacheKey, {
      data: response.data,
      timestamp: now
    });

    return response.data;
  } catch (error) {
    console.error('Error fetching all select options:', error);
    return [];
  }
};