import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Readings from './pages/Readings.jsx';
import Register from './pages/Register.jsx';

function ReportsPlaceholder() {
  return (
    <section className="card">
      <h1>Reports</h1>
      <p className="muted">Reports page coming in PR 8.</p>
    </section>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <main className="container">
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
              path="/reports"
              element={
                <ProtectedRoute>
                  <ReportsPlaceholder />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/readings" replace />} />
          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}
