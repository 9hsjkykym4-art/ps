import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

api.interceptors.response.use(
  res => res,
  err => {
    const message = err.response?.data?.error || err.response?.data?.detail || err.message || 'Ошибка сети'
    return Promise.reject(new Error(message))
  }
)

export const spacesApi = {
  getAll: () => api.get('/spaces/').then(r => r.data),
}

export const sessionsApi = {
  getActive: () => api.get('/sessions/active/').then(r => r.data),
  getHistory: (limit = 50) => api.get(`/sessions/history/?limit=${limit}`).then(r => r.data),
  exit: (payload) => api.post('/exit/', payload).then(r => r.data),
}

export const videoApi = {
  upload: (formData, onProgress) => api.post('/upload/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress,
    timeout: 120000,
  }).then(r => r.data),
}

export const invoiceApi = {
  generate: (sessionId, email) => api.post('/invoice/', { session_id: sessionId, email }).then(r => r.data),
}

export const accessApi = {
  check: (plateNumber) => api.post('/access/', { plate_number: plateNumber }).then(r => r.data),
  getLogs: (limit = 20) => api.get(`/access/logs/?limit=${limit}`).then(r => r.data),
}

export const whitelistApi = {
  getAll: () => api.get('/whitelist/').then(r => r.data),
  add: (data) => api.post('/whitelist/', data).then(r => r.data),
  remove: (id) => api.delete(`/whitelist/${id}/`).then(r => r.data),
  toggle: (id, isActive) => api.patch(`/whitelist/${id}/`, { is_active: isActive }).then(r => r.data),
}

export default api
