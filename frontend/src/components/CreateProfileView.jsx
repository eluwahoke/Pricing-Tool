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
    <div className="luxury-form-container" style={{ maxWidth: '600px' }}>
      {/* Luxury Form Header */}
      <header className="luxury-form-header">
        <div className="form-header-left">
          <div className="form-header-icon-wrapper">
            <span>👤</span>
          </div>
          <div className="form-header-title-group">
            <h1 className="form-header-title">New User Profile</h1>
            <span className="form-header-subtitle">Create Your Account</span>
          </div>
        </div>
      </header>

      <div className="luxury-form-card">
        {message && (
          <div style={{
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '25px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: message.includes('success') ? 'rgba(40, 167, 69, 0.1)' : 'rgba(220, 53, 69, 0.1)',
            color: message.includes('success') ? '#28a745' : '#dc3545',
            border: `1px solid ${message.includes('success') ? '#28a745' : '#dc3545'}`
          }}>
            <span>{message.includes('success') ? '✅' : '❌'}</span>
            <span>{message}</span>
          </div>
        )}

        <div className="luxury-form-group" style={{ marginBottom: '20px' }}>
          <label className="luxury-label">Username <span style={{ color: 'var(--color-accent)' }}>*</span></label>
          <input
            type="text"
            value={newProfileData.username}
            onChange={(e) => setNewProfileData({...newProfileData, username: e.target.value})}
            required
            className="luxury-input"
            placeholder="Enter your username"
          />
        </div>

        <div className="luxury-form-group" style={{ marginBottom: '20px' }}>
          <label className="luxury-label">Password <span style={{ color: 'var(--color-accent)' }}>*</span></label>
          <input
            type="password"
            value={newProfileData.password}
            onChange={(e) => setNewProfileData({...newProfileData, password: e.target.value})}
            required
            className="luxury-input"
            minLength="6"
          />
        </div>

        <div className="luxury-form-group" style={{ marginBottom: '20px' }}>
          <label className="luxury-label">Confirm Password <span style={{ color: 'var(--color-accent)' }}>*</span></label>
          <input
            type="password"
            value={newProfileData.confirmPassword}
            onChange={(e) => setNewProfileData({...newProfileData, confirmPassword: e.target.value})}
            required
            className="luxury-input"
            minLength="6"
          />
        </div>

        <div className="luxury-form-group" style={{ marginBottom: '30px' }}>
          <label className="luxury-label">Regional Office <span style={{ color: 'var(--color-accent)' }}>*</span></label>
          {loadingOptions ? (
            <select className="luxury-input" disabled>
              <option>Loading regional offices...</option>
            </select>
          ) : (
            <select
              value={newProfileData.regionalOffice}
              onChange={(e) => setNewProfileData({...newProfileData, regionalOffice: e.target.value})}
              required
              className="luxury-input"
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
          className="btn-primary-modern"
          style={{ width: '100%', marginBottom: '15px' }}
        >
          {isLoading ? 'Creating Profile...' : 'Create Profile'}
        </button>

        <div style={{ textAlign: 'center' }}>
          <button
            onClick={() => setCurrentView('login')}
            className="btn-text-modern"
          >
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
};


export default CreateProfileView;
