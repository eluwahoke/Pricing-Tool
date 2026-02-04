import React from 'react';

const ForgotPasswordView = ({ 
  forgotPasswordData, 
  setForgotPasswordData, 
  handleForgotPassword, 
  isLoading, 
  message, 
  setCurrentView 
}) => (
  <div className="auth-container">
    <div className="auth-card">
      <h2 className="auth-title">Reset Password</h2>
      <div className="auth-form">
        <div className="form-group">
          <label>Email Address</label>
          <input
            type="email"
            value={forgotPasswordData.email}
            onChange={(e) => setForgotPasswordData({...forgotPasswordData, email: e.target.value})}
            required
            className="form-input"
            placeholder="Enter your email address"
          />
        </div>
        <div className="form-group">
          <label>New Password</label>
          <input
            type="password"
            value={forgotPasswordData.newPassword}
            onChange={(e) => setForgotPasswordData({...forgotPasswordData, newPassword: e.target.value})}
            required
            className="form-input"
            minLength="6"
          />
        </div>
        <div className="form-group">
          <label>Confirm New Password</label>
          <input
            type="password"
            value={forgotPasswordData.confirmPassword}
            onChange={(e) => setForgotPasswordData({...forgotPasswordData, confirmPassword: e.target.value})}
            required
            className="form-input"
            minLength="6"
          />
        </div>
        <button onClick={handleForgotPassword} disabled={isLoading} className="btn-primary">
          {isLoading ? 'Resetting Password...' : 'Reset Password'}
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
      
      {message && <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>{message}</div>}
    </div>
  </div>
);

export default ForgotPasswordView;

