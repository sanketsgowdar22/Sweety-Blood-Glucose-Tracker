import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ToastContainer from './components/Toast.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import History from './pages/History.jsx';
import Login from './pages/Login.jsx';
import Readings from './pages/Readings.jsx';
import Register from './pages/Register.jsx';
import Reports from './pages/Reports.jsx';

const ROUTE_TITLES = {
  '/login': 'Log in – Sweety',
  '/register': 'Create account – Sweety',
  '/readings': 'Readings – Sweety',
  '/history': 'History – Sweety',
  '/reports': 'Reports – Sweety',
};

function RouteFocusManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = ROUTE_TITLES[pathname] || 'Sweety – Blood Glucose Tracker';
    const heading = document.querySelector('main h1');
    if (heading) {
      heading.focus({ preventScroll: true });
    }
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <a href="#main" className="skip-link">
            Skip to content
          </a>
          <RouteFocusManager />
          <Navbar />
          <main id="main" className="container">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/readings"
                element={
                  <ProtectedRoute>
                    <Readings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <History />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute>
                    <Reports />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/readings" replace />} />
            </Routes>
          </main>
          <ToastContainer />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
