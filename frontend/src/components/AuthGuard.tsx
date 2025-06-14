// src/components/AuthGuard.tsx
import { ReactNode, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter, useLocation } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface AuthGuardProps {
  children: ReactNode
  requireAuth?: boolean
  redirectTo?: string
  fallback?: ReactNode
}

export function AuthGuard({ 
  children, 
  requireAuth = true, 
  redirectTo = '/sign-in',
  fallback 
}: AuthGuardProps) {
  const { loading, isAuthenticated } = useAuth()
  const router = useRouter()
  const location = useLocation()

  // Quick check for stored token (immediate check without waiting for API)
  const hasStoredToken = () => {
    const token = localStorage.getItem('auth_token')
    const userData = localStorage.getItem('user_data')
    const companyData = localStorage.getItem('company_data')
    return !!(token && userData && companyData)
  }

  useEffect(() => {
    // Don't redirect while still loading
    if (loading) return

    // If route requires authentication
    if (requireAuth) {
      // First check if we have stored token (immediate check)
      if (!hasStoredToken()) {
        toast.error('Authentication Required', {
          description: 'Please sign in to access this page.',
          duration: 4000,
        })
        
        const currentPath = location.pathname + location.search
        const redirectUrl = `${redirectTo}?redirect=${encodeURIComponent(currentPath)}`
        
        router.navigate({ to: redirectUrl, replace: true })
        return
      }

      // If we have stored token but user context isn't loaded yet, wait
      if (hasStoredToken() && !isAuthenticated) {
        return
      }

      // If context loaded but user is not authenticated (token invalid)
      if (!isAuthenticated) {
        toast.error('Session Expired', {
          description: 'Your session has expired. Please sign in again.',
          duration: 4000,
        })
        
        const currentPath = location.pathname + location.search
        const redirectUrl = `${redirectTo}?redirect=${encodeURIComponent(currentPath)}`
        
        router.navigate({ to: redirectUrl, replace: true })
        return
      }
    }

    // If route requires no authentication but user is authenticated (like sign-in/sign-up pages)
    if (!requireAuth && (isAuthenticated || hasStoredToken())) {
      router.navigate({ to: '/', replace: true })
      return
    }
  }, [loading, isAuthenticated, requireAuth, redirectTo, router, location.pathname, location.search])

  // Show loading spinner while checking authentication
  if (loading) {
    return fallback || (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // For protected routes - check both stored token and auth state
  if (requireAuth) {
    // If no stored token, show redirect message
    if (!hasStoredToken()) {
      return fallback || (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="h-6 w-6 animate-spin mx-auto" />
            <p className="text-muted-foreground">Redirecting to sign in...</p>
          </div>
        </div>
      )
    }

    // If have stored token but not authenticated yet (context still loading)
    if (hasStoredToken() && !isAuthenticated) {
      return fallback || (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="h-6 w-6 animate-spin mx-auto" />
            <p className="text-muted-foreground">Authenticating...</p>
          </div>
        </div>
      )
    }

    // If context loaded but not authenticated (invalid token)
    if (!isAuthenticated) {
      return fallback || (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="h-6 w-6 animate-spin mx-auto" />
            <p className="text-muted-foreground">Session expired, redirecting...</p>
          </div>
        </div>
      )
    }
  }

  // For public routes - check if should redirect authenticated users
  if (!requireAuth && (isAuthenticated || hasStoredToken())) {
    return fallback || (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-6 w-6 animate-spin mx-auto" />
          <p className="text-muted-foreground">Redirecting to dashboard...</p>
        </div>
      </div>
    )
  }

  // Render the protected content
  return <>{children}</>
}

// Convenience component for protecting dashboard/admin routes
export function ProtectedRoute({ children, ...props }: Omit<AuthGuardProps, 'requireAuth'>) {
  return (
    <AuthGuard requireAuth={true} {...props}>
      {children}
    </AuthGuard>
  )
}

// Convenience component for public routes (sign-in, sign-up) that redirect if user is already authenticated
export function PublicRoute({ children, ...props }: Omit<AuthGuardProps, 'requireAuth'>) {
  return (
    <AuthGuard requireAuth={false} {...props}>
      {children}
    </AuthGuard>
  )
}

// Hook for component-level auth checking without redirect
export function useAuthStatus() {
  const { user, loading, isAuthenticated } = useAuth()
  
  return {
    user,
    loading,
    isAuthenticated,
    canAccessProtected: isAuthenticated,
    shouldRedirectToAuth: !loading && !isAuthenticated,
    shouldRedirectToDashboard: !loading && isAuthenticated
  }
}