import axios from 'axios'
import {
  clearSession,
  emitAuthChanged,
  getSession,
  hasValidToken,
  setSession,
} from './session'
import { refreshAccessToken } from './auth'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

const http = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

let refreshPromise = null

function isAuthEndpoint(url = '') {
  return url.includes('/api/auth/login') || url.includes('/api/auth/refresh')
}

http.interceptors.request.use((config) => {
  const session = getSession()

  if (hasValidToken(session)) {
    config.headers.Authorization = `Bearer ${session.accessToken}`
  }

  return config
})

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config ?? {}
    const status = error?.response?.status

    if (
      status !== 401 ||
      originalRequest._retry ||
      originalRequest.skipAuthRefresh ||
      isAuthEndpoint(originalRequest.url)
    ) {
      return Promise.reject(error)
    }

    const session = getSession()

    if (!session?.refreshToken) {
      clearSession()
      emitAuthChanged()
      return Promise.reject(error)
    }

    try {
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken(session.refreshToken)
      }

      const newAccessToken = await refreshPromise
      const currentSession = getSession()

      if (!currentSession) {
        throw new Error('Session missing while applying refreshed token')
      }

      setSession({
        ...currentSession,
        accessToken: newAccessToken,
      })

      originalRequest._retry = true
      originalRequest.headers = {
        ...(originalRequest.headers ?? {}),
        Authorization: `Bearer ${newAccessToken}`,
      }

      return http.request(originalRequest)
    } catch (refreshError) {
      clearSession()
      emitAuthChanged()
      return Promise.reject(refreshError)
    } finally {
      refreshPromise = null
    }
  },
)

export default http