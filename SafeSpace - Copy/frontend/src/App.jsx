import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';

// Import Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AddCamera from './pages/AddCamera';
import Alerts from './pages/Alerts';
import Profile from './pages/Profile';

// Import Components
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import ViewAnomalies from './components/ViewAnomalies';
import PageLoader from './components/PageLoader'; // Ensure this component exists

// This new component handles the loading state and animated routes
function AppContent() {
  const location = useLocation();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // When the page location changes, trigger the loader
    setLoading(true);

    // Set a timer to ensure the loader is visible for a minimum duration (e.g., 2 seconds)
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000); // 2 seconds

    // Clean up the timer if the component unmounts or location changes again
    return () => clearTimeout(timer);
  }, [location.pathname]); // This effect runs every time the URL path changes

  return (
    <main style={{ paddingTop: '80px' }}>
      {/* AnimatePresence handles the exit/enter animations of components */}
      <AnimatePresence mode="wait">
        {loading ? (
          // If loading, show the PageLoader animation
          <PageLoader key="loader" />
        ) : (
          // When loading is false, show the page content with a fade-in effect
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/add-camera" element={<ProtectedRoute><AddCamera /></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute><Alerts /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/view-anomalies" element={<ProtectedRoute><ViewAnomalies /></ProtectedRoute>} />
            <Route path="*" element={<LandingPage />} />
          </Routes>
        )}
      </AnimatePresence>
    </main>
  );
}

// The main App component now wraps everything in the AuthProvider and Router
export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <AppContent />
      </Router>
    </AuthProvider>
  );
}