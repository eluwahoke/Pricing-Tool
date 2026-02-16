import { useState, useEffect } from 'react';
import './App.css';
import './styles/admin.css';
import "primereact/resources/themes/saga-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import 'leaflet/dist/leaflet.css';
import 'react-toastify/dist/ReactToastify.css';
import API_BASE_URL from './config/api';  // ✅ Import API config

// Import all view components
import LoginView from './components/LoginView';
import CreateProfileView from './components/CreateProfileView';
import ForgotPasswordView from './components/ForgotPasswordView';
import HomeView from './components/HomeView';
import LandingView from './components/LandingView';
import BasicInfo from "./components/BasicInfo";
import RiskDetails from "./components/RiskDetails";
import AdditionalRiskDetail from "./components/AdditionalRiskDetail";
import Quotation from "./components/Quotation";
import QuotePage from './components/QuotationsView';
import PageWrapper from "./components/PageWrapper";
import AdminDashboard from "./components/AdminDashboard";
import PDFPreview from "./components/PDFPreview";
import ProfileView from "./components/ProfileView";

function App() {
  const [currentView, setCurrentView] = useState('login');
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [quoteData, setQuoteData] = useState({})
  const [premiumCalculations, setPremiumCalculations] = useState(null);
  const [selectedPremium, setSelectedPremium] = useState("original-premium");
  const [additionalDiscount, setAdditionalDiscount] = useState(0);
  const [discountError, setDiscountError] = useState("");

  // Login form state
  const [loginData, setLoginData] = useState({
    username: '',
    password: ''
  });
  
  // New profile form state
  const [newProfileData, setNewProfileData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    regionalOffice: ''
  });

  // Forgot password form state
  const [forgotPasswordData, setForgotPasswordData] = useState({
    email: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const regionalOffices = [
    'ARCSA',
    'DIFC',
    'WARO',
    'Cairo',
    'Abidjan',
    'Mauritius',
    'Casablanca'
  ];

  // Simulate API call with fetch
  const fetchAPI = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/users`);
      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  useEffect(() => {
    fetchAPI();
  }, []);

  // Handle login
  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginData)
      });
      
      const data = await response.json();
      if (data.success) {
        setCurrentUser(data.user);
        setCurrentView('home');
        setMessage('Login successful!');
      } else {
        setMessage('Invalid credentials. Please try again.');
      }
    } catch (error) {
      setMessage('Login failed. Please check your credentials.');
    }
    
    setIsLoading(false);
  };

  // Handle create new profile
  const handleCreateProfile = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');

    if (newProfileData.password !== newProfileData.confirmPassword) {
      setMessage('Passwords do not match.');
      setIsLoading(false);
      return;
    }

    if (newProfileData.password.length < 6) {
      setMessage('Password must be at least 6 characters long.');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: newProfileData.username,
          password: newProfileData.password,
          regionalOffice: newProfileData.regionalOffice
        })
      });
      
      const data = await response.json();
      if (data.success) {
        setMessage('Profile created successfully! You can now log in.');
        setCurrentView('login');
        setNewProfileData({ username: '', password: '', confirmPassword: '', regionalOffice: '' });
      } else {
        setMessage(data.message || 'Failed to create profile.');
      }
    } catch (error) {
      setMessage('Error creating profile. Please try again.');
    }
    
    setIsLoading(false);
  };

  // Handle forgot password
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');

    if (forgotPasswordData.newPassword !== forgotPasswordData.confirmPassword) {
      setMessage('Passwords do not match.');
      setIsLoading(false);
      return;
    }
              
    if (forgotPasswordData.newPassword.length < 6) {
      setMessage('Password must be at least 6 characters long.');
      setIsLoading(false);
      return;
    }
                    
    try {
      const response = await fetch(`${API_BASE_URL}/api/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: forgotPasswordData.email,
          newPassword: forgotPasswordData.newPassword
        })
      });
      
      const data = await response.json();
      if (data.success) {
        setMessage('Password reset successfully! You can now log in with your new password.');
        setCurrentView('login');
        setForgotPasswordData({ email: '', newPassword: '', confirmPassword: '' });
      } else {
        setMessage(data.message || 'Failed to reset password.');
      }
    } catch (error) {
      setMessage('Error resetting password. Please try again.');
    }
    
    setIsLoading(false);
  };

  // Handle logout
  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('login');
    setLoginData({ username: '', password: '' });
    setMessage('');
  };

  const resetQuote = () => {
    setQuoteData({
      underwriter: "",
      insured: "",
      cedant: "",
      broker: "",
      propDamageLimit: 0,
      businessintLimit: 0,
      terrorismLimit: 0,
      tsi: 0,
      lossLimit: 0,
      topLocLimit: 0,
      arcShare: 0,
      arcLiability: 0,
      ceedingCommission: 0,
      brokerage: 0,
      tax: 0,
      otherDeductions: 0,
      discountLoadingFactor: 0,
      occupancy: null,
      security: null,
      currency: null,
      policyWording: null,
      boa: null,
      uwStatus: null,
      startDate: null,
      endDate: null,
      warCoverageRequired: "no",
      miningRisk: "no",
      governmentAsset: "no",
      pastThreats: "no",
      constructionRisk: "no",
      t3i: "",
    });
    
    setPremiumCalculations(null);
    setSelectedPremium("original-premium");
    setAdditionalDiscount(0);
    setDiscountError("");
  };

  // Render current view
  const renderView = () => {
    switch(currentView) {
      case 'login':
        return (
          <LoginView 
            loginData={loginData}
            setLoginData={setLoginData}
            handleLogin={handleLogin}
            isLoading={isLoading}
            message={message}
            setCurrentView={setCurrentView}
          />
        );
      case 'createProfile':
        return (
          <CreateProfileView 
            newProfileData={newProfileData}
            setNewProfileData={setNewProfileData}
            handleCreateProfile={handleCreateProfile}
            isLoading={isLoading}
            message={message}
            setCurrentView={setCurrentView}
            regionalOffices={regionalOffices}
          />
        );
      case 'forgotPassword':
        return (
          <ForgotPasswordView 
            forgotPasswordData={forgotPasswordData}
            setForgotPasswordData={setForgotPasswordData}
            handleForgotPassword={handleForgotPassword}
            isLoading={isLoading}
            message={message}
            setCurrentView={setCurrentView}
          />
        );
      case 'home':
        return (
          <HomeView
            currentUser={currentUser}
            handleLogout={handleLogout}
            setCurrentView={setCurrentView}
          />
        );
      case 'landing':
        return (
          <LandingView 
            currentUser={currentUser}
            handleLogout={handleLogout}
            setCurrentView={setCurrentView}
            resetQuote={resetQuote}
          />
        );
      case 'basicInfo':
        return (
          <BasicInfo 
            setCurrentView={setCurrentView}
            quoteData={quoteData}
            setQuoteData={setQuoteData}
            currentUser={currentUser}
          />
        );
      case 'riskDetails':
        return (
          <RiskDetails 
            setCurrentView={setCurrentView}
            quoteData={quoteData}
            setQuoteData={setQuoteData}
          />
        );
      case 'additionalRiskDetail':
        return (
          <AdditionalRiskDetail 
            setCurrentView={setCurrentView}
            quoteData={quoteData}
            setQuoteData={setQuoteData}
          />
        );
      case 'quotation':
        return (
          <Quotation
            setCurrentView={setCurrentView}
            quoteData={quoteData}
            setQuoteData={setQuoteData}
            premiumCalculations={premiumCalculations}
            setPremiumCalculations={setPremiumCalculations}
            selectedPremium={selectedPremium}
            setSelectedPremium={setSelectedPremium}
            additionalDiscount={additionalDiscount}
            setAdditionalDiscount={setAdditionalDiscount}
            discountError={discountError}
            setDiscountError={setDiscountError}
            currentUser={currentUser}
            resetQuote={resetQuote}
          />
        );
      case 'quote':
        return (
          <QuotePage 
            setCurrentView={setCurrentView}
            setQuoteData={setQuoteData}
            currentUser={currentUser}  
          />
        );
      case 'profile':
        return (
          <ProfileView
            currentUser={currentUser}
            setCurrentUser={setCurrentUser}
            handleLogout={handleLogout}
            setCurrentView={setCurrentView}
          />
        );
      case 'admin':
        return (
          <AdminDashboard 
            setCurrentView={setCurrentView}
          />
        );
      case "pdf-preview":
        return (
          <PDFPreview 
            quoteData={quoteData} 
            setCurrentView={setCurrentView} 
          />
        );
      default:
        return (
          <LoginView 
            loginData={loginData}
            setLoginData={setLoginData}
            handleLogin={handleLogin}
            isLoading={isLoading}
            message={message}
            setCurrentView={setCurrentView}
          />
        );
    }
  };

  return (
    <PageWrapper currentView={currentView}>
      {renderView()}
      
      <ToastContainer
        position="top-center"
        autoClose={4000}
        toastClassName="big-toast"
        bodyClassName="big-toast-body"
      />
    </PageWrapper>
  );
}

export default App;