import { CalendarDays, ChartLine, Droplet, History, LogOut } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <header className="app-header">
        <div className="app-header-inner">
          <NavLink to={isAuthenticated ? '/readings' : '/login'} className="brand">
            <Droplet size={20} aria-hidden="true" />
            <span>Sweety</span>
          </NavLink>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {isAuthenticated ? (
              <>
                <NavLink to="/readings" className="nav-link">
                  Readings
                </NavLink>
                <NavLink to="/history" className="nav-link">
                  History
                </NavLink>
                <NavLink to="/reports" className="nav-link">
                  Reports
                </NavLink>
                {user?.name && <span className="nav-user">Hi, {user.name}</span>}
                <button type="button" className="btn btn-secondary btn-small" onClick={handleLogout}>
                  <LogOut size={16} aria-hidden="true" />
                  <span>Log out</span>
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="nav-link">
                  Log in
                </NavLink>
                <NavLink to="/register" className="nav-link">
                  Create account
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>

      {isAuthenticated && (
        <nav className="mobile-tab-bar" aria-label="Mobile navigation">
          <NavLink to="/readings" className="mobile-tab">
            <CalendarDays size={20} aria-hidden="true" />
            <span>Readings</span>
          </NavLink>
          <NavLink to="/history" className="mobile-tab">
            <History size={20} aria-hidden="true" />
            <span>History</span>
          </NavLink>
          <NavLink to="/reports" className="mobile-tab">
            <ChartLine size={20} aria-hidden="true" />
            <span>Reports</span>
          </NavLink>
          <button type="button" className="mobile-tab mobile-tab-btn" onClick={handleLogout}>
            <LogOut size={20} aria-hidden="true" />
            <span>Log out</span>
          </button>
        </nav>
      )}
    </>
  );
}
