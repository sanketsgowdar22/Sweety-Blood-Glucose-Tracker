import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { getApiError } from '../api/client.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { isAuthenticated, login, sessionMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/readings" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    clearSessionMessage();
    setSubmitting(true);

    try {
      await login({ email, password });
      navigate('/readings');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="panel auth-card">
      <h1 tabIndex={-1}>Log in</h1>
      <p className="muted auth-subtitle">Log your glucose up to four times a day.</p>

      {sessionMessage && !error && <ErrorMessage message={sessionMessage} variant="banner" />}
      {error && !error.field && <ErrorMessage message={error.message} variant="banner" />}

      <form onSubmit={handleSubmit} className="form" noValidate>
        <div className="form-group">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
              clearSessionMessage();
            }}
            required
            autoComplete="email"
          />
          {error?.field === 'email' && <ErrorMessage message={error.message} />}
        </div>

        <div className="form-group">
          <label htmlFor="login-password">Password</label>
          <div className="password-field">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
                clearSessionMessage();
              }}
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              className="btn btn-secondary password-toggle"
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              <span>{showPassword ? 'Hide' : 'Show'}</span>
            </button>
          </div>
          {error?.field === 'password' && <ErrorMessage message={error.message} />}
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="auth-switch">
        New to Sweety? <Link to="/register">Create an account</Link>
      </p>
    </section>
  );
}
