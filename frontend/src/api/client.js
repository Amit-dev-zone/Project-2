const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function getStoredToken() {
  return localStorage.getItem('lms_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('lms_token', token);
  } else {
    localStorage.removeItem('lms_token');
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Request failed.');
  }
  return data;
}
