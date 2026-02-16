import React, { useState, useEffect } from 'react';
import API_BASE_URL from '../config/api';

const ProfileView = ({ currentUser, setCurrentUser, handleLogout, setCurrentView }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [saveMsg, setSaveMsg] = useState('');

  // Change password
  const [showPwForm, setShowPwForm] = useState(false);
  const [pwData, setPwData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, [currentUser]);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/profile?username=${currentUser?.username}`);
      const data = await res.json();
      if (data.success) {
        setProfile(data.profile);
        setEditData({
          fullName: data.profile.fullName || '',
          employeeId: data.profile.employeeId || '',
          jobTitle: data.profile.jobTitle || '',
          department: data.profile.department || '',
          email: data.profile.email || ''
        });
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaveMsg('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: currentUser?.username, ...editData })
      });
      const data = await res.json();
      if (data.success) {
        setProfile(prev => ({ ...prev, ...data.user }));
        setCurrentUser(prev => ({ ...prev, ...data.user }));
        setEditing(false);
        setSaveMsg('Profile updated successfully!');
        setTimeout(() => setSaveMsg(''), 3000);
      } else {
        setSaveMsg(data.message || 'Failed to update.');
      }
    } catch (err) {
      console.error('Profile save error:', err);
      setSaveMsg('Error saving profile. Check your connection.');
    }
  };

  const handleChangePw = async (e) => {
    e.preventDefault();
    setPwMsg('');
    if (pwData.newPassword !== pwData.confirmPassword) { setPwMsg('Passwords do not match.'); return; }
    if (pwData.newPassword.length < 6) { setPwMsg('Min 6 characters.'); return; }

    setPwLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: currentUser?.username, currentPassword: pwData.currentPassword, newPassword: pwData.newPassword })
      });
      const data = await res.json();
      setPwMsg(data.message);
      if (data.success) {
        setPwData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setTimeout(() => setShowPwForm(false), 2000);
      }
    } catch {
      setPwMsg('Error changing password.');
    } finally {
      setPwLoading(false);
    }
  };

  const getInitials = (name) => {
    if (name && name.includes(' ')) return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    return (currentUser?.username || '?').slice(0, 2).toUpperCase();
  };

  const formatDate = (iso) => {
    if (!iso) return 'Never';
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const formatCurrency = (val) => {
    if (!val) return '$0.00';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
  };

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-light-bg)' }}>Loading profile...</div>;

  return (
    <div className="profile-page">
      {/* Nav */}
      <nav className="dashboard-nav">
        <div className="dashboard-nav-content">
          <div className="nav-left">
            <img src="/africarelogo.png" alt="Africa Re Logo" className="dashboard-logo" />
            <div className="home-nav-links">
              <button onClick={() => setCurrentView('home')} className="home-nav-link">Home</button>
              <button onClick={() => setCurrentView('landing')} className="home-nav-link">Dashboard</button>
              <button className="home-nav-link active">Profile</button>
            </div>
          </div>
          <div className="nav-right">
            <div className="user-badge">
              <span className="user-name">{currentUser?.username}</span>
              <span className="user-region">{currentUser?.regionalOffice}</span>
            </div>
          </div>
        </div>
      </nav>

      <div className="profile-body">
        {/* Profile Header */}
        <div className="profile-header-card">
          <div className="profile-header-avatar">
            {getInitials(profile?.fullName)}
          </div>
          <div className="profile-header-info">
            <h1 className="profile-header-name">{profile?.fullName || currentUser?.username}</h1>
            <p className="profile-header-title">{profile?.jobTitle || 'Underwriter'} — {profile?.regionalOffice}</p>
            <div className="profile-header-badges">
              <span className="profile-badge">{profile?.isAdmin ? '👑 Admin' : '📋 Underwriter'}</span>
              <span className="profile-badge profile-badge-active">● Active</span>
            </div>
          </div>
          <button className="profile-edit-btn" onClick={() => setEditing(!editing)}>
            {editing ? '✕ Cancel' : '✏️ Edit Profile'}
          </button>
        </div>

        {saveMsg && (
          <div className={`profile-toast ${saveMsg.includes('success') ? 'success' : 'error'}`}>
            {saveMsg}
          </div>
        )}

        <div className="profile-content-grid">
          {/* Left: Staff Info + Access */}
          <div className="profile-col">
            {/* Staff Information */}
            <div className="profile-card">
              <h3 className="profile-card-title">👤 Staff Information</h3>
              <div className="profile-field-grid">
                <div className="profile-field">
                  <label>Full Name</label>
                  {editing ? (
                    <input className="luxury-input" value={editData.fullName} onChange={e => setEditData({ ...editData, fullName: e.target.value })} placeholder="Enter full name" />
                  ) : (
                    <span>{profile?.fullName || '—'}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Employee ID</label>
                  {editing ? (
                    <input className="luxury-input" value={editData.employeeId} onChange={e => setEditData({ ...editData, employeeId: e.target.value })} placeholder="e.g. ARC-001" />
                  ) : (
                    <span>{profile?.employeeId || '—'}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Job Title</label>
                  {editing ? (
                    <select className="luxury-input" value={editData.jobTitle} onChange={e => setEditData({ ...editData, jobTitle: e.target.value })}>
                      <option value="Underwriter">Underwriter</option>
                      <option value="Senior Underwriter">Senior Underwriter</option>
                      <option value="Admin">Admin</option>
                      <option value="Manager">Manager</option>
                      <option value="Analyst">Analyst</option>
                    </select>
                  ) : (
                    <span>{profile?.jobTitle || 'Underwriter'}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Department</label>
                  {editing ? (
                    <input className="luxury-input" value={editData.department} onChange={e => setEditData({ ...editData, department: e.target.value })} placeholder="e.g. Underwriting" />
                  ) : (
                    <span>{profile?.department || '—'}</span>
                  )}
                </div>
                <div className="profile-field">
                  <label>Regional Office</label>
                  <span>{profile?.regionalOffice}</span>
                </div>
                <div className="profile-field">
                  <label>Work Email</label>
                  {editing ? (
                    <input className="luxury-input" value={editData.email} onChange={e => setEditData({ ...editData, email: e.target.value })} placeholder="email@africa-re.com" />
                  ) : (
                    <span>{profile?.email || '—'}</span>
                  )}
                </div>
              </div>
              {editing && (
                <button className="btn-primary-modern" style={{ width: '100%', marginTop: '16px' }} onClick={handleSave}>
                  Save Changes
                </button>
              )}
            </div>

            {/* Access Details */}
            <div className="profile-card">
              <h3 className="profile-card-title">🔐 Access Details</h3>
              <div className="profile-field-grid">
                <div className="profile-field">
                  <label>Username</label>
                  <span>{profile?.username}</span>
                </div>
                <div className="profile-field">
                  <label>Access Level</label>
                  <span>{profile?.isAdmin ? 'Administrator' : 'Underwriter'}</span>
                </div>
                <div className="profile-field">
                  <label>Account Status</label>
                  <span className="profile-status-active">● Active</span>
                </div>
                <div className="profile-field">
                  <label>Last Login</label>
                  <span>{formatDate(profile?.lastLogin)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Stats + Activity + Password */}
          <div className="profile-col">
            {/* Quote Stats */}
            <div className="profile-card">
              <h3 className="profile-card-title">📊 Quotation Summary</h3>
              <div className="profile-stats-grid">
                <div className="profile-stat-box">
                  <div className="profile-stat-number">{profile?.totalQuotes || 0}</div>
                  <div className="profile-stat-label">Quotes Created</div>
                </div>
                <div className="profile-stat-box">
                  <div className="profile-stat-number">{formatCurrency(profile?.totalPremiumHandled)}</div>
                  <div className="profile-stat-label">Total Premium</div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="profile-card">
              <h3 className="profile-card-title">📋 Recent Activity</h3>
              {(!profile?.recentQuotes || profile.recentQuotes.length === 0) ? (
                <p className="profile-empty">No quotes yet.</p>
              ) : (
                <div className="profile-activity-list">
                  {profile.recentQuotes.map((q, i) => (
                    <div key={i} className="profile-activity-item">
                      <div className="activity-icon">📝</div>
                      <div className="activity-info">
                        <span className="activity-ref">{q.reference_number}</span>
                        <span className="activity-insured">{q.insured}</span>
                      </div>
                      <span className="activity-date">{formatDate(q.created_at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Change Password */}
            <div className="profile-card">
              <h3 className="profile-card-title profile-section-toggle" onClick={() => { setShowPwForm(!showPwForm); setPwMsg(''); }}>
                🔒 Change Password
                <span className="profile-toggle-icon">{showPwForm ? '▲' : '▼'}</span>
              </h3>
              {showPwForm && (
                <form onSubmit={handleChangePw}>
                  <div className="profile-form-group">
                    <label className="luxury-label">Current Password</label>
                    <input type="password" className="luxury-input" value={pwData.currentPassword} onChange={e => setPwData({ ...pwData, currentPassword: e.target.value })} required placeholder="Current password" />
                  </div>
                  <div className="profile-form-group">
                    <label className="luxury-label">New Password</label>
                    <input type="password" className="luxury-input" value={pwData.newPassword} onChange={e => setPwData({ ...pwData, newPassword: e.target.value })} required minLength="6" placeholder="New password" />
                  </div>
                  <div className="profile-form-group">
                    <label className="luxury-label">Confirm Password</label>
                    <input type="password" className="luxury-input" value={pwData.confirmPassword} onChange={e => setPwData({ ...pwData, confirmPassword: e.target.value })} required minLength="6" placeholder="Confirm" />
                  </div>
                  {pwMsg && <div className={`profile-message ${pwMsg.includes('success') ? 'success' : 'error'}`}>{pwMsg}</div>}
                  <button type="submit" disabled={pwLoading} className="btn-primary-modern" style={{ width: '100%' }}>
                    {pwLoading ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              )}
            </div>

            {/* Logout */}
            <button className="profile-logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileView;
