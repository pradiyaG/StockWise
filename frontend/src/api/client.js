import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const client = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('stockwise_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const storeId = localStorage.getItem('stockwise_store');
  if (storeId) config.headers['X-Store-Id'] = storeId;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('stockwise_token');
      localStorage.removeItem('stockwise_user');
      localStorage.removeItem('stockwise_store');
      localStorage.removeItem('stockwise_store_info');
      if (!window.location.pathname.startsWith('/login') && window.location.pathname !== '/') {
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

export default client;

// Auth
export const authAPI = {
  login: (data) => client.post('/auth/login', data),
  register: (data) => client.post('/auth/register', data),
  me: () => client.get('/auth/me'),
  updateProfile: (data) => client.put('/auth/profile', data),
};

// Products
export const productsAPI = {
  getAll: (params) => client.get('/products', { params }),
  getOne: (id) => client.get(`/products/${id}`),
  create: (data) => client.post('/products', data),
  update: (id, data) => client.put(`/products/${id}`, data),
  remove: (id) => client.delete(`/products/${id}`),
  counts: () => client.get('/products/counts'),
  byBarcode: (code) => client.get(`/products/barcode/${code}`),
  reconcile: (id, data) => client.post(`/products/${id}/reconcile`, data),
};

// Transactions
export const transactionsAPI = {
  getAll: (params) => client.get('/transactions', { params }),
  getOne: (id) => client.get(`/transactions/${id}`),
  create: (data) => client.post('/transactions', data),
  approve: (id, data) => client.post(`/transactions/${id}/approve`, data),
  initiateTransfer: (data) => client.post('/transactions/transfers', data),
  decideTransfer: (id, data) => client.post(`/transactions/transfers/${id}/decide`, data),
  transferHistory: (params) => client.get('/transactions/transfers/history', { params }),
  transferGroup: (groupId) => client.get(`/transactions/transfers/group/${groupId}`),
};

// Analytics
export const analyticsAPI = {
  dashboard: () => client.get('/analytics/dashboard'),
  health: (id) => (id ? client.get(`/analytics/health/${id}`) : client.get('/analytics/health')),
  reorder: () => client.get('/analytics/reorder'),
  forecast: (productId, days = 14) => client.get(`/analytics/forecast/${productId}`, { params: { days } }),
  forecastSummary: (productId, days = 14) => client.get(`/analytics/forecast-summary/${productId}`, { params: { days } }),
  storeForecasts: (days = 14) => client.get('/analytics/forecasts', { params: { days } }),
  stockouts: (days = 14) => client.get('/analytics/stockouts', { params: { days } }),
  anomalies: (days = 7) => client.get('/analytics/anomalies', { params: { days } }),
  alerts: (params) => client.get('/analytics/alerts', { params }),
  resolveAlert: (id) => client.put(`/analytics/alerts/${id}/resolve`),
  approvals: (params) => client.get('/analytics/approvals', { params }),
  auditLogs: (params) => client.get('/analytics/audit-logs', { params }),
  assistant: (message) => client.post('/analytics/assistant', { message }),
};

// Meta
export const metaAPI = {
  categories: () => client.get('/meta/categories'),
  createCategory: (data) => client.post('/meta/categories', data),
  suppliers: () => client.get('/meta/suppliers'),
  createSupplier: (data) => client.post('/meta/suppliers', data),
  users: () => client.get('/meta/users'),
};

// Stores (owner's shops)
export const storesAPI = {
  types: () => client.get('/stores/types'),
  list: (type) => client.get('/stores', { params: { type } }),
  create: (data) => client.post('/stores', data),
};
