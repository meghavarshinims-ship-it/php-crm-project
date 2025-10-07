import { toast as sonnerToast } from 'sonner'

interface ToastOptions {
  id?: string
  description?: string | React.ReactNode
  duration?: number
  action?: any
}

// Create a map to track active toasts by message content
const activeToasts = new Set<string>()

const createUniqueToast = (
  type: 'success' | 'error' | 'warning' | 'info' | 'message' | 'loading',
  message: string,
  options: ToastOptions = {}
) => {
  // Create a unique key based on message and description
  const toastKey = `${type}-${message}-${options.description || ''}`
  
  // If this toast is already active, don't show another one
  if (activeToasts.has(toastKey)) {
    return
  }
  
  // Add to active toasts
  activeToasts.add(toastKey)
  
  // Create the toast with auto-cleanup
  const toastId = sonnerToast[type](message, {
    ...options,
    id: options.id || toastKey,
    onDismiss: () => {
      activeToasts.delete(toastKey)
    },
    onAutoClose: () => {
      activeToasts.delete(toastKey)
    }
  })
  
  // Auto-cleanup after duration (fallback)
  setTimeout(() => {
    activeToasts.delete(toastKey)
  }, options.duration || 4000)
  
  return toastId
}

export const toast = {
  success: (message: string, options?: ToastOptions) => 
    createUniqueToast('success', message, options),
  
  error: (message: string, options?: ToastOptions) => 
    createUniqueToast('error', message, options),
  
  warning: (message: string, options?: ToastOptions) => 
    createUniqueToast('warning', message, options),
  
  info: (message: string, options?: ToastOptions) => 
    createUniqueToast('info', message, options),

  message: (message: string, options?: ToastOptions) => 
    createUniqueToast('message', message, options),

  loading: (message: string, options?: ToastOptions) => 
    createUniqueToast('loading', message, options),

  dismiss: (toastId?: string | number) => {
    if (toastId) {
      sonnerToast.dismiss(toastId)
      // Clean up from our tracking set if it exists
      activeToasts.forEach(key => {
        if (key.includes(String(toastId))) {
          activeToasts.delete(key)
        }
      })
    } else {
      // Dismiss all toasts
      sonnerToast.dismiss()
      activeToasts.clear()
    }
  },
}