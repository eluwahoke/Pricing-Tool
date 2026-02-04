import React from 'react';

const LandingView = ({ 
  currentUser, 
  handleLogout, 
  setCurrentView,
  resetQuote
}) => (
  <div className="landing-container">
    <header className="landing-header">
      <div className="logo-container">
        <img 
          src="/arclogo2.png" 
          alt="ARC Logo" 
          className="arc-logo"
        />
      </div>
      
      <h1>Political Violence & Terrorism Pricing Tool</h1>
      <div className="user-info">
        <span>Welcome, {currentUser?.username}</span>
        <span className="regional-office">
          ({currentUser?.regionalOffice})
          {currentUser?.isAdmin && <span style={{ marginLeft: '8px', color: '#ffd700' }}>👑 Admin</span>}
        </span>
        <button onClick={handleLogout} className="btn-logout">Logout</button>
      </div>
    </header>
    
    <main className="landing-main">
      <div className="landing-content">
        <h2>Welcome to the Pricing Tool Dashboard</h2>
        <p>Select an option below to get started:</p>
        
        <div className="tool-grid">
          <div className="tool-card">
            <h3>📝 Pricing Tool</h3>
            <p>Calculate quotes for Political Violence and Terrorism coverage</p>
            <button 
              onClick={() => {
                resetQuote();
                setCurrentView('basicInfo');
              }}
              className="btn-primary"
            >
              New Quote
            </button>
          </div>
          
          <div className="tool-card">
            <h3>📊 Quote Database</h3>
            <p>View and manage quotes from your region ({currentUser?.regionalOffice})</p>
            <button 
              className="btn-primary"
              onClick={() => setCurrentView('quote')}
            >
              View Quotes
            </button>
          </div>
          
          {/* ✅ Only show Admin Panel if user is admin */}
          {currentUser?.isAdmin && (
            <div className="tool-card" style={{ borderColor: '#ffd700', borderWidth: '2px' }}>
              <h3>⚙️ Admin Panel 👑</h3>
              <p>Manage system configuration, rates, and setup data</p>
              <button
                className="btn-primary"
                onClick={() => setCurrentView("admin")}
                style={{ background: 'linear-gradient(135deg, #ffd700 0%, #ffed4e 100%)', color: '#000' }}
              >
                Admin Dashboard
              </button>
            </div>
          )}

          <div className="tool-card">
            <h3>💬 Support</h3>
            <p>Get help and access documentation</p>
            <button className="btn-secondary" disabled>
              Coming Soon
            </button>
          </div>
        </div>

        {/* ✅ Regional info notice */}
        <div style={{ 
          marginTop: '40px', 
          padding: '20px', 
          background: '#f0f4f8', 
          borderRadius: '8px',
          border: '1px solid #d1d9e0'
        }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#333' }}>📍 Regional Access</h4>
          <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
            You are logged in as <strong>{currentUser?.username}</strong> from the <strong>{currentUser?.regionalOffice}</strong> region.
            {currentUser?.isAdmin ? (
              <span> As an admin, you can access all quotes from all regions in the Quote Database.</span>
            ) : (
              <span> You can only view and manage quotes from your region.</span>
            )}
          </p>
        </div>
      </div>
    </main>
  </div>
);

export default LandingView;