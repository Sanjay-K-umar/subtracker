import axios from 'axios';
import Cookies from 'js-cookie';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      Cookies.remove('token');
      if (typeof window !== 'undefined') {
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const auth = {
  getGoogleUrl: () => api.get('/auth/google/url'),
  getMe: () => api.get('/auth/me'),
  updatePreferences: (data: any) => api.put('/auth/preferences', data),
  logout: () => api.post('/auth/logout'),
  deleteAccount: () => api.delete('/auth/account'),
};

// Subscriptions
export const subscriptions = {
  getAll: (params?: any) => api.get('/subscriptions', { params }),
  getSummary: () => api.get('/subscriptions/summary'),
  getOne: (id: string) => api.get(`/subscriptions/${id}`),
  create: (data: any) => api.post('/subscriptions', data),
  update: (id: string, data: any) => api.put(`/subscriptions/${id}`, data),
  delete: (id: string) => api.delete(`/subscriptions/${id}`),
  cancel: (id: string) => api.post(`/subscriptions/${id}/cancel`),
  getPending: () => api.get('/subscriptions/pending/confirmation'),
  confirm: (id: string, confirmed: boolean) => api.post(`/subscriptions/${id}/confirm`, { confirmed }),
  getUnused: () => api.get('/subscriptions/unused/detect'),
};

// Emails
export const emails = {
  sync: () => api.post('/emails/sync'),
  getStatus: () => api.get('/emails/status'),
  getHistory: (params?: any) => api.get('/emails/history', { params }),
};

// Reminders  
export const reminders = {
  getAll: (params?: any) => api.get('/reminders', { params }),
  getUpcoming: (days?: number) => api.get('/reminders/upcoming', { params: { days } }),
  create: (data: any) => api.post('/reminders', data),
  delete: (id: string) => api.delete(`/reminders/${id}`),
  dismiss: (id: string) => api.post(`/reminders/${id}/dismiss`),
};

// Alerts
export const alerts = {
  getAll: () => api.get('/alerts'),
  getCount: () => api.get('/alerts/count'),
  read: (id: string) => api.post(`/alerts/${id}/read`),
  dismiss: (id: string) => api.post(`/alerts/${id}/dismiss`),
  dismissAll: () => api.post('/alerts/dismiss-all'),
};

// Planner
export const planner = {
  generate: (type: string, preferences: any) => api.post('/planner/generate', { type, preferences }),
  getPlans: (params?: any) => api.get('/planner/plans', { params }),
  getPlan: (id: string) => api.get(`/planner/plans/${id}`),
  toggleFavorite: (id: string) => api.put(`/planner/plans/${id}/favorite`),
  deletePlan: (id: string) => api.delete(`/planner/plans/${id}`),
};

export default api;
