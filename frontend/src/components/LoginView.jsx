import React from 'react';

const LoginView = ({
  loginData,
  setLoginData,
  handleLogin,
  isLoading,
  message,
  setCurrentView
}) => (
  <div className="africa-re-login">
    {/* Top Navigation Bar - Matching Africa Re Website */}
    <nav className="login-nav">
      <div className="login-nav-content">
        <img
          src="/africarelogo.png"
          alt="Africa Re Logo"
          className="login-nav-logo"
        />
      </div>
    </nav>

    {/* Main Login Content */}
    <div className="login-main">
      {/* Left Side - 3D Visual */}
      <div className="login-visual-section">
        <div className="login-visual-content">
          <img
            src="/africa-3d-hero.png"
            alt="Africa Reinsurance Network"
            className="africa-3d-map"
          />
          <div className="visual-text">
            <span style={{
              background: 'var(--color-secondary)',
              color: 'var(--text-primary)',
              padding: '5px 15px',
              borderRadius: '50px',
              fontSize: '11px',
              fontWeight: '800',
              textTransform: 'uppercase',
              letterSpacing: '2px',
              display: 'inline-block',
              marginBottom: '15px'
            }}>
              Established 1976
            </span>
            <h1 className="visual-title" style={{
              fontFamily: "'Titillium Web', sans-serif",
              fontSize: '3rem',
              fontWeight: '700',
              color: '#fff',
              lineHeight: '0.9',
              margin: '0',
              textTransform: 'uppercase',
              letterSpacing: '2px',
              filter: 'drop-shadow(0 10px 30px rgba(0,0,0,0.5))'
            }}>
              AFRICA<br />
              <span style={{ color: 'var(--color-secondary)' }}>RE</span>
            </h1>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="login-form-section">
        <div className="login-form-container">
          {/* Gold Accent Strip */}
          <div className="gold-accent-strip"></div>

          <div className="login-card-modern">
            <div className="login-header-modern">
              <h2>Secure Login</h2>
              <p className="login-subtitle-modern">Access your premium calculator</p>
            </div>

            <form className="login-form-modern" onSubmit={handleLogin}>
              <div className="form-group-modern">
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  type="text"
                  value={loginData.username}
                  onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
                  required
                  className="input-modern"
                  placeholder="Enter your username"
                  autoComplete="username"
                />
              </div>

              <div className="form-group-modern">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  required
                  className="input-modern"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
              </div>

              <div className="form-actions-modern">
                <button
                  type="button"
                  onClick={() => setCurrentView('forgotPassword')}
                  className="link-modern"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary-modern"
              >
                {isLoading ? (
                  <>
                    <span className="spinner"></span>
                    Signing In...
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

            <div className="login-footer-modern">
              <p>Don't have an account?</p>
              <button
                onClick={() => setCurrentView('createProfile')}
                className="btn-text-modern"
              >
                Create New Profile
              </button>
            </div>

            {message && (
              <div className={`message-modern ${message.includes('success') ? 'success' : 'error'}`}>
                {message}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default LoginView;
