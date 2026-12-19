import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import ProtectedRoute from '../components/ProtectedRoute.jsx';
import { useAuth } from '../context/AuthContext.jsx';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}));

describe('ProtectedRoute', () => {
  test('redirects unauthenticated users to /login', () => {
    useAuth.mockReturnValue({ isAuthenticated: false, loading: false });

    render(
      <MemoryRouter initialEntries={['/readings']}>
        <Routes>
          <Route path="/login" element={<h1>Login screen</h1>} />
          <Route
            path="/readings"
            element={
              <ProtectedRoute>
                <h1>Readings screen</h1>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Login screen' })).toBeInTheDocument();
  });

  test('renders protected content when authenticated', () => {
    useAuth.mockReturnValue({ isAuthenticated: true, loading: false });

    render(
      <MemoryRouter initialEntries={['/readings']}>
        <Routes>
          <Route path="/login" element={<h1>Login screen</h1>} />
          <Route
            path="/readings"
            element={
              <ProtectedRoute>
                <h1>Readings screen</h1>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Readings screen' })).toBeInTheDocument();
  });
});
