// src/config/api.js
/**
 * API Configuration
 * This file centralizes all API endpoint configuration
 * and handles environment-based URL selection
 */

// Get API URL from environment variable or use default
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

// Remove trailing slash if present
const BASE_URL = API_URL.replace(/\/$/, '');

// Export configured API base URL
export default BASE_URL;

// Export common API endpoints
export const API_ENDPOINTS = {
  // Auth endpoints
  LOGIN: `${BASE_URL}/api/login`,
  REGISTER: `${BASE_URL}/api/register`,
  RESET_PASSWORD: `${BASE_URL}/api/reset-password`,
  
  // User endpoints
  USERS: `${BASE_URL}/api/users`,
  UNDERWRITERS: `${BASE_URL}/api/underwriters`,
  
  // Quote endpoints
  QUOTES: `${BASE_URL}/api/quotes`,
  QUOTES_SEARCH: `${BASE_URL}/api/quotes/search`,
  CALCULATE_PREMIUM: `${BASE_URL}/api/calculate-premium`,
  
  // CSV/Config endpoints
  CSV_SELECT_OPTIONS: `${BASE_URL}/api/csv/select-options`,
  CSV_BASE_RATES: `${BASE_URL}/api/csv/base-rates`,
  CSV_COUNTRY_RATES: `${BASE_URL}/api/csv/country-rates`,
  CSV_FIRST_LOSS_RATES: `${BASE_URL}/api/csv/first-loss-rates`,
  CSV_UNDERWRITERS: `${BASE_URL}/api/csv/underwriters`,
  
  // Admin endpoints
  ADMIN_SELECT_OPTIONS: `${BASE_URL}/api/admin/select-options`,
  ADMIN_BASE_RATES: `${BASE_URL}/api/admin/base-rates`,
  ADMIN_COUNTRY_RATES: `${BASE_URL}/api/admin/country-rates`,
  ADMIN_FIRST_LOSS_RATES: `${BASE_URL}/api/admin/first-loss-rates`,
};

// Helper function to build URLs with query parameters
export const buildUrl = (baseUrl, params = {}) => {
  const url = new URL(baseUrl, window.location.origin);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.append(key, value);
    }
  });
  return url.toString();
};

console.log('🔧 API Configuration:', {
  baseUrl: BASE_URL,
  environment: import.meta.env.MODE,
  viteApiUrl: import.meta.env.VITE_API_URL
});