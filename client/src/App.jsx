// -----------------------------------------------------------------------------
// App Component
// -----------------------------------------------------------------------------
// This file defines the main App component for the Train Reservation System.
// It manages authentication state, handles login/logout, and provides routing
// for the single-page application.
// -----------------------------------------------------------------------------

import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import API from './API';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

import { TrainLayout, LoginLayout, NotFoundLayout } from './components/Layout';
import ToastNotification from './components/ToastNotification';

//----------------------------------------------------------------------------
function App() {

  //----------------------------------------------------------------------------
  // State management using React hooks

  // User information
  const [user, setUser] = useState(null);
  // If TOTP is required for the user
  const [totpRequired, setTotpRequired] = useState(false);
  // Global message to display to the user (e.g., success or error messages)
  const [message, setMessage] = useState('');
  // Type of message to display (success, warning, danger)
  const [messageType, setMessageType] = useState('danger');
  // Show toast notification
  const [showToast, setShowToast] = useState(false);

  const navigate = useNavigate();

  //----------------------------------------------------------------------------
  // Check session on mount
  // This effect runs once when the component mounts to check if the user is logged in
  useEffect(() => {
    API.getUserInfo()
      .then(u => setUser(u))
      .catch(() => setUser(null));
  }, []);

  //----------------------------------------------------------------------------
  // Handle user login
  async function handleLogin(credentials) {
    try {
      const res = await API.logIn(credentials);
      
      // Check if TOTP is required (user is logged in but needs 2FA)
      if (!res.isTotp && res.username) {
        setTotpRequired(true);
        setUser(res); // Set user but with isTotp: false
      } else {
        setUser(res);
        setTotpRequired(false);
        
        navigate('/');
      }
      setMessage('');
    } catch (err) {
      setUser(null);
      setTotpRequired(false);
      setMessage('');
      throw new Error(err.error || 'Login failed. Please check your credentials.');
    }
  }

  //-----------------------------------------------------------------------------
  // Handle TOTP verification
  async function handleTotp(token) {
    try {
      const res = await API.logInTotp(token);
      setUser(res);
      setTotpRequired(false);
        
      setMessage('');
      navigate('/');
    } catch (err) {
      throw new Error(err.error || 'Invalid TOTP token. Please try again.');
    }
  }

  //-----------------------------------------------------------------------------
  // Handle skipping TOTP (limited access)
  async function handleSkipTotp() {
    if (user) {
      // User stays logged in but without 2FA privileges
      setTotpRequired(false);
      
      setMessage('Logged in with limited access. Complete 2FA for first class reservations.');
      setMessageType('warning');
      setShowToast(true);
      navigate('/');
    }
  }

  //-----------------------------------------------------------------------------
  // Handle back to train seats (logout and clear session)
  async function handleBackToTrainSeats() {
    try {
      // Clear the session on the server
      await API.logOut();
    } catch (err) {
      // Even if logout fails on server, clear client state
      console.error('Logout error:', err);
    } finally {
      // Clear all client state
      setUser(null);
      setTotpRequired(false);
      
      setMessage('');
      navigate('/');
    }
  }

  //-----------------------------------------------------------------------------
  // Handle user logout
  async function handleLogout() {
    try {
      await API.logOut();
      setUser(null);
      setTotpRequired(false);
      
      setMessage('');
      navigate('/');
      navigate(0); //Needed in order to refresh the page, otherwise states will keep the same values

    } catch (err) {
      console.error('Logout error:', err);
    }
  }

  //-----------------------------------------------------------------------------
  // Global message handler
  const showMessage = (msg, type = 'danger') => {
    setMessage(msg);
    setMessageType(type);
    setShowToast(true);
  };

  // Handle toast close
  const handleToastClose = () => {
    setShowToast(false);
    setMessage('');
  };

  //############################################################################
  // --- Routing ---
  return (
    <div 
      className="min-vh-100" 
      style={{ 
        background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 50%, #1e40af 100%)' 
      }}
    >
      <Routes>
        <Route 
          path="/login" 
          element={
            <LoginLayout 
              onLogin={handleLogin} 
              totpRequired={totpRequired} 
              onTotp={handleTotp} 
              onSkipTotp={handleSkipTotp}
              onBackToTrainSeats={handleBackToTrainSeats}
            />
          } 
        />
        <Route 
          path="/" 
          element={
            <TrainLayout 
              user={user} 
              onLogout={handleLogout} 
              showMessage={showMessage}
            />
          } 
        />
        <Route path="*" element={<NotFoundLayout />} />
      </Routes>

      {/* Toast Notification */}
      <ToastNotification
        message={message}
        type={messageType}
        show={showToast}
        onClose={handleToastClose}
      />
    </div>
  );
}

//----------------------------------------------------------------------------
export default App;
