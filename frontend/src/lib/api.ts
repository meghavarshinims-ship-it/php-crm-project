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
  preferred_language?: string
  timezone?: string
  current_time_zone_name?: string
  country_code?: string
  spendio_token?:string
}

export interface Company {
  logo(arg0: string, logo: any): unknown;
  id: number
  name: string
  identifier: string
  company_url: string,
  crm_type: string
  reseller_id: number
  is_reseller?: boolean
  survey_url?: string | null
  tickets_url?: string | null
  timezone?: string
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

export interface CreateWorkspaceData {
  company_id: number;
  [key: string]: any;
}

export interface ApiErrorResponse {
  success: false
  message: string
  error?: string
  errors?: Record<string, string[]>
}

// ============================================
// NEW: Contact Upload Types
// ============================================
export interface UploadField {
  columnHeader: string;
  previewData: string[];
  status: 'mapped' | 'pending';
  mappedTo: string | null;
  object: string;
  updateEmptyValues: boolean;
}

export interface FileUploadResponse {
  success: boolean;
  message: string;
  upload_id?: number;
  progress: number;
  timestamp?: string;
  file_size?: number;
  data?: any
}


export interface ImportRequest {
  fileId: string;
  importMode: 'create-update' | 'create' | 'update';
  mappings: Record<string, string>;
  options: {
    skipEmptyValues: boolean;
    deduplicateBy?: string[];
  };
}

export interface ImportResponse {
  success: boolean;
  data: {
    jobId: string;
    status: 'queued' | 'processing' | 'completed' | 'failed';
    createdCount: number;
    updatedCount: number;
    failedCount: number;
    errors?: Array<{
      row: number;
      field: string;
      message: string;
    }>;
  };
}

export interface ImportProgress {
  success: boolean;
  data: {
    stage: 'uploading' | 'parsing' | 'mapping' | 'importing' | 'complete' | 'error';
    percentage: number;
    message: string;
    recordsProcessed?: number;
    totalRecords?: number;
  };
}

export interface BulkActionItem {
  id: number;
  action_label: string;
  operation: 'Import' | 'Export' | 'Delete';
  status: 'Complete' | 'Processing' | 'Failed' | 'Queued';
  user: {
    id: number;
    name: string;
    initials: string;
  };
  created_at: string;
  completed_at: string | null;
  statistics?: {
    total: number;
    success: number;
    error: number;
  };
}

export interface BulkActionsResponse {
  success: boolean;
  data: BulkActionItem[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
}

export interface BulkActionStats {
  id: string;
  identifier: string;
  status: 'Success' | 'Error';
}

export interface BulkActionStatsResponse {
  success: boolean;
  data: {
    all: number;
    success: number;
    error: number;
    successPercentage: number;
    errorPercentage: number;
    items: BulkActionStats[];
  };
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

    // add subdomain as header if not already present
    if (!config.headers['X-Tenant']) {
        const path = window.location.pathname // e.g. "/first/dashboard"
        const segments = path.split('/').filter(Boolean) // removes empty strings
        const identifier = segments[0] // "first"
        config.headers['X-Tenant'] = identifier
    }

    // Add auth token if available and not already set (e.g., for magic login)
    const token = localStorage.getItem('auth_token')
    if (token && !config.headers['Authorization']) {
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
      localStorage.removeItem('tenant_identifier')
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
    login: (credentials: { email: string; password: string; remember_me?: boolean }): Promise<AxiosResponse<LoginResponse>> =>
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

    // Get session data for magic login
    getMagicSessionData: (token: string, tenantId?: string): Promise<AxiosResponse<LoginResponse>> =>
      axios.post('/magic-session', {}, {
        headers: { 
            Authorization: `Bearer ${token}`
        },
        params: tenantId ? { tenant_id: tenantId } : {}
      }),

  },

  // Company endpoints
  company: {
    // Check if subdomain is available
    checkIdentifier: (subdomain: string): Promise<AxiosResponse<{ available: boolean; subdomain: string }>> =>
      axios.get(`/companies/check-identifier/${subdomain}`),

    // Validate registration data (doesn't create company)
    validateRegistration: (data: any): Promise<AxiosResponse<{ valid: boolean; message: string }>> =>
      // We send the same data structure as the registration endpoint
      axios.post('/validate-company-registration', data),

    // Activate account via token
    activateAccount: (token: string): Promise<AxiosResponse<any>> =>
      axios.get(`/companies/activate-account?token=${token}`),

    // Resend activation email
    resendActivation: (email: string, type: 'signup' | 'expired' = 'signup'): Promise<AxiosResponse<any>> =>
      axios.post('/companies/resend-activation', { email, type }),

    // Create workspace
    createWorkspace: (data: CreateWorkspaceData): Promise<AxiosResponse<any>> =>
      // Data contains company_id and potentially other fields. 
      // Send directly as the body for POST request.
      axios.post('/companies/register', data),

    // Check if company name is available
    checkName: (name: string): Promise<AxiosResponse<{ available: boolean; name: string; message?: string }>> =>
        axios.post('/companies/check-name', { name }),

    // Check if email is available
    checkEmail: (email: string): Promise<AxiosResponse<{ available: boolean; email: string; message?: string }>> =>
        axios.post('/companies/check-email', { email }),
  },

  // ============================================
  // NEW: Contacts Upload & Import endpoints
  // ============================================
  contacts: {
    // Upload CSV file and get field mapping preview
    uploadFile: (
      file: File,
      onUploadProgress?: (progressEvent: any) => void
    ): Promise<AxiosResponse<FileUploadResponse>> => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', 'contacts');

      return axios.post('/contacts/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress,
      });
    },

    // Validate field mappings before import
    validateMappings: (
      fileId: string,
      mappings: Record<string, string>
    ): Promise<AxiosResponse<{ success: boolean; valid: boolean; errors: string[] }>> =>
      axios.post('/contacts/validate-mappings', {
        fileId,
        mappings,
      }),

    // Start import process with mapped fields
    startImport: (request: ImportRequest): Promise<AxiosResponse<ImportResponse>> =>
      axios.post('/contacts/import', request),

    // Get import progress for a specific job
    getImportProgress: (jobId: string): Promise<AxiosResponse<ImportProgress>> =>
      axios.get(`/contacts/import/${jobId}/progress`),

    // Get final import results
    getImportResults: (jobId: string): Promise<AxiosResponse<ImportResponse>> =>
      axios.get(`/contacts/import/${jobId}/results`),

    // Cancel ongoing import
    cancelImport: (jobId: string): Promise<AxiosResponse<{ success: boolean; message: string }>> =>
      axios.post(`/contacts/import/${jobId}/cancel`),

    // Get available field mapping options
    getFieldOptions: (): Promise<AxiosResponse<{
      success: boolean;
      data: Array<{
        value: string;
        label: string;
        required: boolean;
        objectType: 'Contact' | 'Company';
      }>;
    }>> =>
      axios.get('/contacts/field-options'),

    // Download sample CSV template
    downloadTemplate: (): Promise<AxiosResponse<Blob>> =>
      axios.get('/contacts/download-template', {
        responseType: 'blob',
      }),

    // Get bulk actions history
    getBulkActions: (params?: {
      page?: number;
      per_page?: number;
      status?: string;
      operation?: string;
      user_id?: number;
      date_from?: string;
      date_to?: string;
      lang?: string;
    }): Promise<AxiosResponse<BulkActionsResponse>> =>
      axios.get('/contacts-upload-files', { params }),

    getBulkActionStats: (actionId: number, params?: Record<string, any>): Promise<AxiosResponse<BulkActionStatsResponse>> =>
      axios.get(`/contact-uploads/${actionId}/logs`, { params: { limit: 10, ...params } }),

    downloadBulkActionReport: (actionId: number): Promise<AxiosResponse<Blob>> =>
      axios.get(`/contact-download-logs/${actionId}`, {
        responseType: 'blob',
      }),

    // Retry failed import
    retryImport: (jobId: string): Promise<AxiosResponse<ImportResponse>> =>
      axios.post(`/contacts/import/${jobId}/retry`),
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
      return data?.message || data?.error || `An error occurred (${status}). Please try again.`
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

// ============================================
// NEW: Helper functions for file operations
// ============================================

/**
 * Helper to handle file download responses
 */
export function downloadFile(response: AxiosResponse<Blob>, filename: string): void {
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '-';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Validate file before upload
 */
export function validateUploadFile(file: File): { valid: boolean; error?: string } {
  const maxSize = 1024 * 1024 * 1024; // 1GB
  const allowedTypes = ['text/csv', 'application/vnd.ms-excel'];

  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File size exceeds 1GB limit. Current size: ${formatFileSize(file.size)}`,
    };
  }

  if (!allowedTypes.includes(file.type) && !file.name.toLowerCase().endsWith('.csv')) {
    return {
      valid: false,
      error: 'Invalid file type. Please upload a CSV file (.csv)',
    };
  }

  return { valid: true };
}
export const getCategories = async (): Promise<Category[]> => {
   const { data } = await axios.get("/categories", {
    params: {
      sort_by: "asc",
      limit: 'all'
    },
  });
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
    queryFn: async ( ) => {
      await new Promise((r) => setTimeout(r, 300));
      return getCategories();
    },
  });
};
