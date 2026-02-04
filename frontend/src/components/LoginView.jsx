import React from 'react';


const LoginView = ({ 
  loginData, 
  setLoginData, 
  handleLogin, 
  isLoading, 
  message, 
  setCurrentView 
}) => (
  <div className="auth-container">
    <div className="auth-card">
          <img 
            src="/arclogo1.png" 
            alt="ARC Logo" 
            className="arc-logo"
            
          />
      <h2 className="auth-title">Political Violence & Terrorism Pricing Tool</h2>
    
      <div className="auth-form">
        <div className="form-group">
          <label>Username</label>
          <input
            type="text"
            value={loginData.username}
            onChange={(e) => setLoginData({...loginData, username: e.target.value})}
            required
            className="form-input"
          />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            value={loginData.password}
            onChange={(e) => setLoginData({...loginData, password: e.target.value})}
            required
            className="form-input"
          />
        </div>
        <button onClick={handleLogin} disabled={isLoading} className="btn-primary">
          {isLoading ? 'Logging in...' : 'Login'}
        </button>
      </div>
      
      <div className="auth-actions">
        <button 
          onClick={() => setCurrentView('createProfile')}
          className="btn-secondary"
        >
          Create New Profile
        </button>
        <button 
          onClick={() => setCurrentView('forgotPassword')}
          className="btn-link"
        >
          Forgot Password?
        </button>
        <button 
          onClick={() => window.close()}
          className="btn-link"
        >
          Close
        </button>
      </div>
      
      {message && <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>{message}</div>}
    </div>
  </div>
);

export default LoginView;