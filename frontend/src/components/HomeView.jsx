import React, { useState } from 'react';

const HomeView = ({
  currentUser,
  handleLogout,
  setCurrentView
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const getInitials = (user) => (user?.fullName ? user.fullName.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) : (user?.username||'?').slice(0,2).toUpperCase());

  return (
  <div className="home-page">
    {/* Navigation Bar */}
    <nav className="dashboard-nav">
      <div className="dashboard-nav-content">
        <div className="nav-left">
          <img
            src="/africarelogo.png"
            alt="Africa Re Logo"
            className="dashboard-logo"
          />
          <div className="home-nav-links">
            <button
              onClick={() => setCurrentView('home')}
              className="home-nav-link active"
            >
              Home
            </button>
            <button
              onClick={() => setCurrentView('landing')}
              className="home-nav-link"
            >
              Dashboard
            </button>
          </div>
        </div>
        <div className="nav-right">
          <div className="nav-avatar-wrapper">
            <button className="nav-avatar" onClick={() => setShowDropdown(!showDropdown)}>
              {getInitials(currentUser)}
            </button>
            {showDropdown && (
              <div className="nav-avatar-dropdown">
                <div className="dropdown-header">
                  <div className="dropdown-avatar">{getInitials(currentUser)}</div>
                  <div className="dropdown-info">
                    <span className="dropdown-name">{currentUser?.fullName || currentUser?.username}</span>
                    <span className="dropdown-office">{currentUser?.regionalOffice}</span>
                  </div>
                </div>
                <div className="dropdown-divider"></div>
                <button className="dropdown-item" onClick={() => { setShowDropdown(false); setCurrentView('profile'); }}>👤 View Profile</button>
                <button className="dropdown-item" onClick={() => { setShowDropdown(false); setCurrentView('landing'); }}>📊 Dashboard</button>
                <div className="dropdown-divider"></div>
                <button className="dropdown-item dropdown-logout" onClick={handleLogout}>Logout</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>

    {/* Main Content — fits one screen */}
    <div className="home-body">
      {/* Hero Section */}
      <section className="home-hero">
        <div className="home-hero-content">
          <div className="home-hero-text">
            <span className="home-hero-badge">Africa Re — PVT Pricing Tool</span>
            <h1 className="home-hero-title">
              Political Violence<br />
              <span className="text-gold">&amp; Terrorism</span>
            </h1>
            <p className="home-hero-subtitle">Pricing Tool</p>
            <p className="home-hero-description">
              Accurately assess and price political violence and terrorism risks
              across the African continent, powered by Africa Re's underwriting expertise.
            </p>
            <button
              onClick={() => setCurrentView('landing')}
              className="home-hero-cta"
            >
              Go to Dashboard
            </button>
          </div>
          <div className="home-hero-visual">
            <img
              src="/africa-3d-hero.png"
              alt="Africa Coverage Network"
              className="home-hero-image"
            />
          </div>
        </div>
      </section>

      {/* Regional Office Info — visible immediately */}
      <div className="home-info-section">
        <div className="home-region-stats">
          <div className="home-region-stat">
            <div className="stat-icon">📊</div>
            <div className="stat-info">
              <div className="stat-value">{currentUser?.regionalOffice}</div>
              <div className="stat-label">Regional Office</div>
            </div>
          </div>
          <div className="home-region-stat">
            <div className="stat-icon">🌍</div>
            <div className="stat-info">
              <div className="stat-value">Global</div>
              <div className="stat-label">Coverage Network</div>
            </div>
          </div>
        </div>
        <div className="info-banner">
          <div className="info-icon">📍</div>
          <div className="info-content">
            <h5 className="info-title">Regional Access</h5>
            <p className="info-text">
              You are logged in as <strong>{currentUser?.username}</strong> from the <strong>{currentUser?.regionalOffice}</strong> region.
              {currentUser?.isAdmin ? (
                <span> As an admin, you can access all quotes from all regions.</span>
              ) : (
                <span> You can only view and manage quotes from your region.</span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Half — Stats + Cards side by side */}
      <section className="home-bottom">
        {/* Stats Column */}
        <div className="home-stats">
          <div className="home-stats-row">
            <div className="home-stat">
              <div className="home-stat-value">42</div>
              <div className="home-stat-label">Member States</div>
            </div>
            <div className="home-stat">
              <div className="home-stat-value">A</div>
              <div className="home-stat-label">AM Best (Excellent)</div>
            </div>
            <div className="home-stat">
              <div className="home-stat-value">6</div>
              <div className="home-stat-label">Regional Offices</div>
            </div>
            <div className="home-stat">
              <div className="home-stat-value">1976</div>
              <div className="home-stat-label">Established</div>
            </div>
          </div>
        </div>

        {/* Info Cards */}
        <div className="home-cards-grid">
          <div className="home-card">
            <div className="home-card-icon">🛡️</div>
            <h3 className="home-card-title">Risk Assessment</h3>
            <p className="home-card-text">
              Evaluate PVT risks using country-level data, geographic intelligence, and security profiles.
            </p>
          </div>
          <div className="home-card">
            <div className="home-card-icon">🧮</div>
            <h3 className="home-card-title">Premium Calculation</h3>
            <p className="home-card-text">
              Generate accurate premium quotes with automated rate computation and deductible analysis.
            </p>
          </div>
          <div className="home-card">
            <div className="home-card-icon">📋</div>
            <h3 className="home-card-title">Quote Management</h3>
            <p className="home-card-text">
              Save, track, and manage quotations with referral workflows and PDF export.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <p>© 2025 African Reinsurance Corporation. All rights reserved.</p>
      </footer>
    </div>
  </div>
  );
};

export default HomeView;
