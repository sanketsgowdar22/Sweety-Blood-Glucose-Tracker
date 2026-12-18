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
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to={isAuthenticated ? '/readings' : '/login'} className="brand">
          Sweety
        </NavLink>

        <nav className="nav-links">
          {isAuthenticated ? (
            <>
              <NavLink to="/readings" className="nav-link">
                Readings
              </NavLink>
              <NavLink to="/reports" className="nav-link">
                Reports
              </NavLink>
              {user?.name && <span className="nav-user">Hi, {user.name}</span>}
              <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Login
              </NavLink>
              <NavLink to="/register" className="nav-link">
                Register
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
