import { ReactNode, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter, useLocation, useParams } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { toast } from '@/lib/toast-utils'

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
  const { loading, isAuthenticated, tenantIdentifier, company, logout } = useAuth()
  const router = useRouter()
  const location = useLocation()
  const { identifier } = useParams({ strict: false })

  // Quick check for stored token (immediate check without waiting for API)
  const hasStoredToken = () => {
    const token = localStorage.getItem('auth_token')
    const userData = localStorage.getItem('user_data')
    const companyData = localStorage.getItem('company_data')
    const tenant = localStorage.getItem('tenant_identifier')
    return !!(token && userData && companyData && tenant)
  }

  useEffect(() => {
    if (loading) return

    if (requireAuth) {
      if (!hasStoredToken()) {
        // toast.error('Authentication Required', {
        //   description: 'Please sign in to access this page.',
        //   duration: 4000,
        // })
        // Redirect to a generic sign-in page if no identifier is available
        const redirectUrl = identifier ? `/${redirectTo}` : '/sign-in'
        router.navigate({ to: redirectUrl, replace: true })
        return
      }

      if (hasStoredToken() && !isAuthenticated) {
        return
      }

      if (!isAuthenticated) {
        toast.error('Session Expired', {
          description: 'Your session has expired. Please sign in again.',
          duration: 4000,
        })
        // Redirect using company identifier if available
        const currentPath = location.pathname + location.search
        const signInPath = company?.identifier ? `/${company.identifier}/sign-in` : '/sign-in'
        const redirectUrl = `${signInPath}?redirect=${encodeURIComponent(currentPath)}`
        router.navigate({ to: redirectUrl, replace: true })
        return
      }

      // Tenant isolation: Check if current URL identifier matches authenticated company
      if (
        requireAuth &&
        isAuthenticated &&
        company?.identifier &&
        identifier &&
        identifier !== company.identifier &&
        !location.pathname.endsWith('/sign-in')
      ) {
        toast.error('Access Denied', {
          description: 'You are not authorized for this tenant.',
          duration: 4000,
        })
        // Redirect to the correct tenant dashboard
        router.navigate({ to: `/${company.identifier}/`, replace: true })
        return
      }

      // Auto-redirect to correct tenant if user is on wrong URL
      if (
        isAuthenticated &&
        company?.identifier &&
        identifier &&
        identifier !== company.identifier &&
        !location.pathname.endsWith('/sign-in')
      ) {
        const newPath = location.pathname.replace(`/${identifier}/`, `/${company.identifier}/`)
        router.navigate({ to: newPath + location.search, replace: true })
        return
      }
    }

    // For public routes - redirect authenticated users to their dashboard
    if (!requireAuth && (isAuthenticated || hasStoredToken())) {
      const dashboardUrl = company?.identifier ? `/${company.identifier}/` : '/'
      router.navigate({ to: dashboardUrl, replace: true })
      return
    }
  }, [
    loading,
    isAuthenticated,
    requireAuth,
    redirectTo,
    router,
    location.pathname,
    location.search,
    identifier,
    tenantIdentifier,
    company,
    logout,
  ])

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

    // Check tenant access
    if (
      company?.identifier &&
      identifier &&
      identifier !== company.identifier &&
      !location.pathname.endsWith('/sign-in')
    ) {
      return fallback || (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="h-6 w-6 animate-spin mx-auto" />
            <p className="text-muted-foreground">Redirecting to correct tenant...</p>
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

export function ProtectedRoute({ children, ...props }: Omit<AuthGuardProps, 'requireAuth'>) {
  return (
    <AuthGuard requireAuth={true} {...props}>
      {children}
    </AuthGuard>
  )
}

export function PublicRoute({ children, ...props }: Omit<AuthGuardProps, 'requireAuth'>) {
  return (
    <AuthGuard requireAuth={false} {...props}>
      {children}
    </AuthGuard>
  )
}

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