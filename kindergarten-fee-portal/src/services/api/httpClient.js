import axios from 'axios'
import { emitDataChanged } from '../../shared/utils/dataSync'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

export const httpClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor — attach auth token if present
httpClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// Response interceptor — global error handling & live dashboard sync
httpClient.interceptors.response.use(
  (response) => {
    const method = (response.config?.method || '').toLowerCase()
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
      emitDataChanged({ url: response.config?.url || '', method })
    }
    return response.data
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken')
      window.location.href = '/login'
    }
    return Promise.reject(error.response?.data || error)
  },
)
