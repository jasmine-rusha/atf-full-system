import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const client = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request
client.interceptors.request.use(config => {
  const token = localStorage.getItem('atf_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Global 401 handler
client.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('atf_token')
      localStorage.removeItem('atf_user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default client

// ── AUTH ─────────────────────────────────────────────
export const authAPI = {
  login:          (username, password) => {
    const fd = new URLSearchParams({ username, password })
    return axios.post(`${BASE_URL}/api/auth/login`, fd, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    })
  },
  register:       (data)     => client.post('/auth/register', data),
  demoLogin:      ()         => client.post('/auth/demo-login'),
  me:             ()         => client.get('/auth/me'),
  updateProfile:  (data)     => client.patch('/auth/me', data),
  changePassword: (data)     => client.post('/auth/change-password', data),
  listUsers:      ()         => client.get('/auth/users'),
}

// ── PREDICTIONS ──────────────────────────────────────
export const predictAPI = {
  predict:        (data)     => client.post('/predictions/predict', data),
  history:        (params)   => client.get('/predictions/history', { params }),
  getOne:         (id)       => client.get(`/predictions/history/${id}`),
  feedback:       (id, data) => client.patch(`/predictions/history/${id}/feedback`, data),
  alerts:         (params)   => client.get('/predictions/alerts', { params }),
  markRead:       (id)       => client.patch(`/predictions/alerts/${id}/read`),
  markAllRead:    ()         => client.post('/predictions/alerts/mark-all-read'),
  compare:        ()         => client.get('/predictions/compare'),
}

// ── INCIDENTS ────────────────────────────────────────
export const incidentAPI = {
  list:           (params)   => client.get('/incidents/', { params }),
  create:         (data)     => client.post('/incidents/', data),
  getOne:         (id)       => client.get(`/incidents/${id}`),
  update:         (id, data) => client.patch(`/incidents/${id}`, data),
  delete:         (id)       => client.delete(`/incidents/${id}`),
  stats:          ()         => client.get('/incidents/stats/summary'),
}

// ── ANALYTICS ────────────────────────────────────────
export const analyticsAPI = {
  dashboard:      ()         => client.get('/analytics/dashboard'),
  threatSummary:  ()         => client.get('/analytics/threat-summary'),
}

// ── MODELS ───────────────────────────────────────────
export const modelsAPI = {
  metrics:        ()         => client.get('/models/metrics'),
  available:      ()         => client.get('/models/available'),
  labels:         ()         => client.get('/models/attack-labels'),
  retrain:        ()         => client.post('/models/retrain'),
}
