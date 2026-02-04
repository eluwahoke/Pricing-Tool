import React, { useState, useEffect } from 'react';
import { getRegionalOfficeOptions } from '../utils/selectOptions';

const CreateProfileView = ({ 
  newProfileData, 
  setNewProfileData, 
  handleCreateProfile, 
  isLoading, 
  message, 
  setCurrentView
}) => {
  const [regionalOffices, setRegionalOffices] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  useEffect(() => {
    const loadOptions = async () => {
      setLoadingOptions(true);
      try {
        const offices = await getRegionalOfficeOptions();
        setRegionalOffices(offices);
      } catch (error) {
        console.error('Error loading regional office options:', error);
      } finally {
        setLoadingOptions(false);
      }
    };

    loadOptions();
  }, []);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2 className="auth-title">New User Profile</h2>
        <div className="auth-form">
          <div className="form-group">
            <label>Username</label>
            <input
              type="text"
              value={newProfileData.username}
              onChange={(e) => setNewProfileData({...newProfileData, username: e.target.value})}
              required
              className="form-input"
              placeholder="Enter your username"
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={newProfileData.password}
              onChange={(e) => setNewProfileData({...newProfileData, password: e.target.value})}
              required
              className="form-input"
              minLength="6"
            />
          </div>
          <div className="form-group">
            <label>Confirm Password</label>
            <input
              type="password"
              value={newProfileData.confirmPassword}
              onChange={(e) => setNewProfileData({...newProfileData, confirmPassword: e.target.value})}
              required
              className="form-input"
              minLength="6"
            />
          </div>
          <div className="form-group">
            <label>Regional Office</label>
            {loadingOptions ? (
              <select className="form-input" disabled>
                <option>Loading regional offices...</option>
              </select>
            ) : (
              <select
                value={newProfileData.regionalOffice}
                onChange={(e) => setNewProfileData({...newProfileData, regionalOffice: e.target.value})}
                required
                className="form-input"
              >
                <option value="">Select Regional Office</option>
                {regionalOffices.map(office => (
                  <option key={office.value} value={office.value}>
                    {office.label}
                  </option>
                ))}
              </select>
            )}
          </div>
          <button 
            onClick={handleCreateProfile} 
            disabled={isLoading || loadingOptions} 
            className="btn-primary"
          >
            {isLoading ? 'Creating Profile...' : 'Create Profile'}
          </button>
        </div>
        
        <div className="auth-actions">
          <button 
            onClick={() => setCurrentView('login')}
            className="btn-secondary"
          >
            Back to Login
          </button>
        </div>
        
        {message && (
          <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
            {message}
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateProfileView;