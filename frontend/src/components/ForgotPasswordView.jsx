import React from 'react';

const ForgotPasswordView = ({ 
  forgotPasswordData, 
  setForgotPasswordData, 
  handleForgotPassword, 
  isLoading, 
  message, 
  setCurrentView 
}) => (
  <div className="luxury-form-container" style={{ maxWidth: '600px' }}>
    {/* Luxury Form Header */}
    <header className="luxury-form-header">
      <div className="form-header-left">
        <div className="form-header-icon-wrapper">
          <span>🔒</span>
        </div>
        <div className="form-header-title-group">
          <h1 className="form-header-title">Reset Password</h1>
          <span className="form-header-subtitle">Account Recovery</span>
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
        <label className="luxury-label">Email Address <span style={{ color: 'var(--color-accent)' }}>*</span></label>
        <input
          type="email"
          value={forgotPasswordData.email}
          onChange={(e) => setForgotPasswordData({...forgotPasswordData, email: e.target.value})}
          required
          className="luxury-input"
          placeholder="Enter your email address"
        />
      </div>

      <div className="luxury-form-group" style={{ marginBottom: '20px' }}>
        <label className="luxury-label">New Password <span style={{ color: 'var(--color-accent)' }}>*</span></label>
        <input
          type="password"
          value={forgotPasswordData.newPassword}
          onChange={(e) => setForgotPasswordData({...forgotPasswordData, newPassword: e.target.value})}
          required
          className="luxury-input"
          minLength="6"
        />
      </div>

      <div className="luxury-form-group" style={{ marginBottom: '30px' }}>
        <label className="luxury-label">Confirm New Password <span style={{ color: 'var(--color-accent)' }}>*</span></label>
        <input
          type="password"
          value={forgotPasswordData.confirmPassword}
          onChange={(e) => setForgotPasswordData({...forgotPasswordData, confirmPassword: e.target.value})}
          required
          className="luxury-input"
          minLength="6"
        />
      </div>

      <button
        onClick={handleForgotPassword}
        disabled={isLoading}
        className="btn-primary-modern"
        style={{ width: '100%', marginBottom: '15px' }}
      >
        {isLoading ? 'Resetting Password...' : 'Reset Password'}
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

export default ForgotPasswordView;

