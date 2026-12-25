import axios from 'axios'
import { t } from '@/i18n'
import { useAuthStore } from '@/store/authStore'

// In development requests go through the Vite proxy (see vite.config.ts).
const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '/api/v1' : 'https://backend.prohome.uz/api/v1')

const client = axios.create({ baseURL: API_BASE_URL, timeout: 30000 })

client.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(undefined, (error) => {
  // The backend has no refresh endpoint, so an expired session means signing in again.
  if (axios.isAxiosError(error) && error.response?.status === 401 && useAuthStore.getState().isAuthenticated) {
    useAuthStore.getState().logout()
    window.location.replace('/login')
  }
  return Promise.reject(error)
})

export const api = {
  get: <T>(url: string, params?: object) => client.get<T>(url, { params }).then((response) => response.data),
  /** Imports and mass sending take longer than the usual limit. */
  post: <T>(url: string, data?: object, timeout?: number) =>
    client.post<T>(url, data, { timeout }).then((response) => response.data),
  patch: <T>(url: string, data?: object, params?: object) =>
    client.patch<T>(url, data, { params }).then((response) => response.data),
  delete: <T>(url: string) => client.delete<T>(url).then((response) => response.data),
}

/** The API stores either a full URL or just the file name of a document or recording. */
export function getFileUrl(file: string): string {
  if (/^https?:\/\//i.test(file)) return file
  const path = file.replace(/^\/+/, '').replace(/^api\/v1\/docs\//, '')
  return `${API_BASE_URL}/docs/${path}`
}

/** Pictures are stored as a bare file name, with or without the folder. */
export function getImageUrl(file: string): string {
  if (/^https?:\/\//i.test(file)) return file
  const path = file.replace(/^\/+/, '').replace(/^api\/v1\//, '')
  return `${API_BASE_URL}/${path.startsWith('image/') ? path : `image/${path}`}`
}

export function getErrorMessage(error: unknown, fallback: string = t.errors.generic) {
  if (!axios.isAxiosError(error)) return fallback
  if (!error.response) return t.errors.network
  const message: unknown = error.response.data?.message
  if (Array.isArray(message)) return message.join(', ')
  return typeof message === 'string' ? message : fallback
}
