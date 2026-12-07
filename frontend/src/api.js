/**
 * LogSentinel Frontend API Client
 * Connects React UI to FastAPI backend with automatic Bearer token injection.
 */

const API_BASE = 'http://127.0.0.1:8000/api';

export const getAuthToken = () => localStorage.getItem('ls_token');
export const setAuthToken = (token) => localStorage.setItem('ls_token', token);
export const removeAuthToken = () => localStorage.removeItem('ls_token');

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('ls_user');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};
export const setStoredUser = (user) => localStorage.setItem('ls_user', JSON.stringify(user));
export const removeStoredUser = () => localStorage.removeItem('ls_user');

async function request(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // If sending JSON and body is not FormData
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    // Session expired
    removeAuthToken();
    removeStoredUser();
    window.dispatchEvent(new Event('ls-auth-expired'));
    throw new Error('Session expired. Please log in again.');
  }

  if (!res.ok) {
    let errMsg = 'An unexpected error occurred.';
    try {
      const errData = await res.json();
      errMsg = errData.detail || errData.message || JSON.stringify(errData);
    } catch (_) {
      errMsg = await res.text();
    }
    throw new Error(errMsg);
  }

  // Handle blob or text if specified
  if (options.responseType === 'blob') {
    return res.blob();
  }

  return res.json();
}

export const api = {
  // Authentication
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  getMe: () => request('/auth/me'),

  // Dashboard
  getDashboard: (serverId) => request(`/dashboard${serverId ? `?server_id=${serverId}` : ''}`),

  // Servers
  getServers: () => request('/servers'),
  createServer: (data) => request('/servers', { method: 'POST', body: data }),
  updateServer: (id, data) => request(`/servers/${id}`, { method: 'PUT', body: data }),
  deleteServer: (id) => request(`/servers/${id}`, { method: 'DELETE' }),

  // Uploads & Logs
  uploadLogs: (serverId, formData) => request(`/servers/${serverId}/uploads`, { method: 'POST', body: formData }),
  getLogs: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, v);
    });
    return request(`/logs?${query.toString()}`);
  },

  // Alerts
  getAlerts: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, v);
    });
    return request(`/alerts?${query.toString()}`);
  },

  // Incidents
  getIncidents: (status, severity) => {
    const query = new URLSearchParams();
    if (status) query.append('status', status);
    if (severity) query.append('severity', severity);
    return request(`/incidents?${query.toString()}`);
  },
  getIncidentDetail: (id) => request(`/incidents/${id}`),
  updateIncident: (id, data) => request(`/incidents/${id}`, { method: 'PATCH', body: data }),

  // Recommendations & Response
  getRecommendations: () => request('/recommendations'),

  // Reports
  getReports: () => request('/reports'),
  exportCsv: async () => {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE}/reports/export-csv`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to export CSV');
    return res.blob();
  },
  exportJson: () => request('/reports/export-json'),

  // Admin
  getAdminClients: () => request('/admin/clients'),
  getAdminAudits: () => request('/admin/audits'),

  // Demo Seeder
  seedDemo: () => request('/sample-data/seed', { method: 'POST' }),
};
