import { useQuery } from '@tanstack/react-query';
import axios, { AxiosResponse } from 'axios'

// API Configuration

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;


// Configure axios defaults
axios.defaults.baseURL = API_BASE_URL
axios.defaults.withCredentials = true
axios.defaults.withXSRFToken = true

// Types for API responses
export interface User {
  id: number
  name: string
  email: string
  role: any
  is_master_admin?: boolean
  permissions: string[]
}

export interface Company {
  logo(arg0: string, logo: any): unknown;
  id: number
  name: string
  identifier: string
  company_url: string,
  crm_type: string
  reseller_id: number
  is_reseller?:boolean
}

export interface LoginResponse {
  success: boolean
  message: string
  data: {
    user: User
    company: Company
    token: string
  }
}

export interface RegisterData {
  name: string
  email: string
  phone: string
  crm_type: string
  address: string
  identifier: string
  password: string
  password_confirmation: string,
  country_code: string
  category_id?: number;
}

export interface ApiErrorResponse {
  success: false
  message: string
  error?: string
  errors?: Record<string, string[]>
}
export interface Category {
  id: number;
  name: string;
  group: string;
}
// Helper function to get CSRF token from cookie
function getCsrfToken(): string | null {
  const cookies = document.cookie.split(';')
  for (let cookie of cookies) {
    const [name, value] = cookie.trim().split('=')
    if (name === 'XSRF-TOKEN') {
      return decodeURIComponent(value)
    }
  }
  return null
}

// Configure axios interceptors
axios.interceptors.request.use(
  (config) => {

    // add subdomain as header
    const path = window.location.pathname // e.g. "/first/dashboard"
    const segments = path.split('/').filter(Boolean) // removes empty strings
    const identifier = segments[0] // "first"
    config.headers['X-Tenant'] = identifier

    // Add auth token if available
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }

    // Add CSRF token
    const csrfToken = getCsrfToken()
    if (csrfToken) {
      config.headers['X-XSRF-TOKEN'] = csrfToken
    }

    // Ensure proper headers
    config.headers['Accept'] = 'application/json'
    if (!(config.data instanceof FormData)) {
      config.headers['Content-Type'] = 'application/json';
    } else {
      // If data is FormData, remove Content-Type so Axios sets it automatically with boundary
      delete config.headers['Content-Type'];
    }


    return config
  },
  (error) => Promise.reject(error)
)

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid - clear auth data
      localStorage.removeItem('auth_token')
      localStorage.removeItem('user_data')
      localStorage.removeItem('company_data')
    }

    return Promise.reject(error)
  }
)

// API functions organized by feature
export const api = {
  // Authentication endpoints
  auth: {
    // Get CSRF cookie before making authenticated requests
    getCsrfCookie: (): Promise<AxiosResponse> =>
      axios.get('/sanctum/csrf-cookie'),

    // Login user
    login: (credentials: { email: string; password: string }): Promise<AxiosResponse<LoginResponse>> =>
      axios.post('/auth/login', credentials),

    // Logout user
    logout: (): Promise<AxiosResponse> =>
      axios.post('/auth/logout'),

    // Register new company and user
    register: (data: RegisterData): Promise<AxiosResponse<LoginResponse>> =>
      axios.post('/companies/register', data),

     // Forgot password
    forgotPassword: (data: { work_email: string }): Promise<AxiosResponse> =>
      axios.post('/forgot-password', data),
    
    // Reset password
    resetPassword: (data: {
      token: string;
      work_email: string;
      password: string;
      password_confirmation: string;
    }): Promise<AxiosResponse> => axios.post('/reset-password', data),
    
  },

  // Company endpoints
  company: {
    // Check if subdomain is available
    checkIdentifier: (subdomain: string): Promise<AxiosResponse<{ available: boolean; subdomain: string }>> =>
      axios.get(`/companies/check-identifier/${subdomain}`),
  },

  // Generic API call helper
  call: <T = any>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, data?: any): Promise<AxiosResponse<T>> =>
    axios({
      method: method.toLowerCase(),
      url,
      data,
    }),
}

// Error handling helper
export function handleApiError(error: any): string {
  if (!error.response) {
    // Network error
    return 'Unable to connect to server. Please check your internet connection and try again.'
  }

  const { status, data } = error.response

  switch (status) {
    case 400:
      return data?.message || 'Bad request. Please check your input.'

    case 401:
      return data?.message || 'Invalid credentials. Please check your email and password.'

    // case 403:
    //   return 'You do not have permission to perform this action.'

    case 404:
      return 'The requested resource was not found.'

    case 419:
      return 'Your session has expired. Please refresh the page and try again.'

    case 422:
      // Laravel validation errors
      if (data?.errors) {
        const firstError = Object.values(data.errors)[0]
        return Array.isArray(firstError) ? firstError[0] : String(firstError)
      }
      return data?.message || 'Validation failed. Please check your input.'

    case 429:
      return 'Too many requests. Please wait a moment and try again.'

    case 500:
      return 'Server error. Please try again later or contact support.'

    case 503:
      return 'Service temporarily unavailable. Please try again later.'

    default:
      return data?.message || `An error occurred (${status}). Please try again.`
  }
}

// Utility functions for error types
export function isAuthError(error: any): boolean {
  return error.response?.status === 401
}

export function isValidationError(error: any): boolean {
  return error.response?.status === 422
}

export function isNetworkError(error: any): boolean {
  return !error.response
}

// Helper to format Laravel validation errors
export function formatValidationErrors(error: any): Record<string, string> {
  if (!isValidationError(error) || !error.response?.data?.errors) {
    return {}
  }

  const errors: Record<string, string> = {}
  const apiErrors = error.response.data.errors

  for (const [field, messages] of Object.entries(apiErrors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      errors[field] = messages[0]
    }
  }

  return errors
}

export const getCategories = async (): Promise<Category[]> => {
  const { data } = await axios.get("/categories");
  const payload = data?.data || data || [];
  return payload.map((c: any) => ({
    id: c.id,
    name: c.name || "N/A",
    group: c.group || "Others",
  }));
};
export const useCategories = () => {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      await new Promise((r) => setTimeout(r, 300));
      return getCategories();
    },
  });
};