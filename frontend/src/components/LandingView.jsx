import React, { useState } from 'react';

const LandingView = ({
  currentUser,
  handleLogout,
  setCurrentView,
  resetQuote
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const getInitials = (user) => (user?.fullName ? user.fullName.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) : (user?.username||'?').slice(0,2).toUpperCase());

  return (
  <div className="landing-modern">
    {/* Professional Navigation Bar */}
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
              className="home-nav-link"
            >
              Home
            </button>
            <button
              onClick={() => setCurrentView('landing')}
              className="home-nav-link active"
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
                <button className="dropdown-item" onClick={() => { setShowDropdown(false); setCurrentView('home'); }}>🏠 Home</button>
                <div className="dropdown-divider"></div>
                <button className="dropdown-item dropdown-logout" onClick={handleLogout}>Logout</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>

    {/* Slim Welcome Bar */}
    <div className="dashboard-welcome-bar">
      <div className="welcome-bar-content">
        <h2 className="welcome-bar-title">
          Welcome to Your <span className="text-gold">Dashboard</span>
        </h2>
        <p className="welcome-bar-subtitle">PVT Pricing Tool — {currentUser?.regionalOffice} Office</p>
      </div>
    </div>

    {/* Main Dashboard Cards */}
    <main className="dashboard-main">
      <div className="dashboard-container">
        <h3 className="section-title">Quick Actions</h3>

        <div className="dashboard-grid">
          {/* New Quote Card */}
          <div className="dashboard-card card-animate">
            <div className="card-icon-wrapper">
              <div className="card-icon">📝</div>
            </div>
            <h4 className="card-title">Create New Quote</h4>
            <p className="card-description">
              Calculate premiums for Political Violence and Terrorism coverage
            </p>
            <button
              onClick={() => {
                resetQuote();
                setCurrentView('basicInfo');
              }}
              className="btn-card-primary"
            >
              New Quote
            </button>
          </div>

          {/* Quote Database Card */}
          <div className="dashboard-card card-animate">
            <div className="card-icon-wrapper">
              <div className="card-icon">📊</div>
            </div>
            <h4 className="card-title">Quote Database</h4>
            <p className="card-description">
              View and manage quotes from your region ({currentUser?.regionalOffice})
            </p>
            <button
              className="btn-card-primary"
              onClick={() => setCurrentView('quote')}
            >
              View Quotes
            </button>
          </div>

          {/* Admin Panel Card (Conditional) */}
          {currentUser?.isAdmin && (
            <div className="dashboard-card card-animate card-admin">
              <div className="card-icon-wrapper">
                <div className="card-icon">👑</div>
              </div>
              <h4 className="card-title">Admin Panel</h4>
              <p className="card-description">
                Manage system configuration, rates, and setup data
              </p>
              <button
                className="btn-card-admin"
                onClick={() => setCurrentView("admin")}
              >
                Admin Dashboard
              </button>
            </div>
          )}

          {/* Support Card */}
          <div className="dashboard-card card-animate card-disabled">
            <div className="card-icon-wrapper">
              <div className="card-icon">💬</div>
            </div>
            <h4 className="card-title">Support</h4>
            <p className="card-description">
              Get help and access documentation
            </p>
            <button className="btn-card-secondary" disabled>
              Coming Soon
            </button>
          </div>
        </div>

      </div>
    </main>
  </div>
  );
};

export default LandingView;
