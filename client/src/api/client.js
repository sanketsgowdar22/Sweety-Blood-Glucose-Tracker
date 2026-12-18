import axios from 'axios';

export const TOKEN_KEY = 'sweety_token';
export const USER_KEY = 'sweety_user';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
});

let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    // Keep invalid login/register 401 errors inline instead of triggering a logout redirect.
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      if (onUnauthorized) {
        onUnauthorized('Your session ended. Log in again to continue.');
      }
    }

    return Promise.reject(error);
  }
);

export function getErrorMessage(err) {
  return err?.response?.data?.error?.message || 'Something went wrong. Please try again.';
}

export function getApiError(err) {
  return {
    message: getErrorMessage(err),
    field: err?.response?.data?.error?.field || null,
  };
}

export default apiClient;
