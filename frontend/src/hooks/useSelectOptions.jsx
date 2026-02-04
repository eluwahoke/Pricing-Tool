// src/hooks/useSelectOptions.js
import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = '/api/admin';

/**
 * Custom hook to fetch select options dynamically from the database
 * @param {string} category - The category to fetch options for
 * @returns {Object} - { options, loading, error, refetch }
 */
export const useSelectOptions = (category) => {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOptions = async () => {
    if (!category) {
      setOptions([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await axios.get(`${API_BASE}/options/${encodeURIComponent(category)}`);
      setOptions(response.data || []);
    } catch (err) {
      console.error(`Error fetching options for ${category}:`, err);
      setError(err.message);
      setOptions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOptions();
  }, [category]);

  return {
    options,
    loading,
    error,
    refetch: fetchOptions
  };
};

/**
 * Hook to fetch all available categories
 */
export const useCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE}/categories`);
        setCategories(response.data || []);
      } catch (err) {
        console.error('Error fetching categories:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return { categories, loading, error };
};

export default useSelectOptions;