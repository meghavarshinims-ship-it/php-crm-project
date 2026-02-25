import { ReactNode, useEffect, useRef } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter, useLocation, useParams } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import NotFoundError from '@/features/errors/not-found-error'

interface AuthGuardProps {
  children: ReactNode
  requireAuth?: boolean
  redirectTo?: string
  fallback?: ReactNode
}

export function AuthGuard({
  children,
  requireAuth = true,
  fallback
}: AuthGuardProps) {
  const { loading, isAuthenticated, company, logout } = useAuth()
  const router = useRouter()
  const location = useLocation()
  const { identifier } = useParams({ strict: false })
  const lastRedirect = useRef<string>('')

  // Quick check for stored token (immediate check without waiting for API)
  const hasStoredToken = () => {
    const token = localStorage.getItem('auth_token')
    const userData = localStorage.getItem('user_data')
    const companyData = localStorage.getItem('company_data')
    const tenant = localStorage.getItem('tenant_identifier')
    return !!(token && userData && companyData && tenant)
  }

  // Compute sign-in path
  const computeSignInPath = () => {
    return '/sign-in'
  }

  const isOnSignInPage = () => {
    return location.pathname === '/sign-in' || location.pathname.endsWith('/sign-in')
  }

  useEffect(() => {
    if (loading) {
      console.log('[AuthGuard] Loading auth state...')
      return
    }

    const currentLocation = location.pathname + (location.search || '')
    console.log('[AuthGuard] Check:', {
      requireAuth,
      hasToken: hasStoredToken(),
      isAuthenticated,
      currentLocation,
      isOnSignIn: isOnSignInPage(),
      companyIdentifier: company?.identifier,
      urlIdentifier: identifier,
      lastRedirect: lastRedirect.current
    })

    // Prevent redirect loops by checking if we just redirected to this location
    if (lastRedirect.current === currentLocation) {
      console.log('[AuthGuard] Skipping redirect - just redirected here')
      lastRedirect.current = '' // Reset after preventing loop
      return
    }

    // Protected routes handling
    if (requireAuth) {
      const hasToken = hasStoredToken()
      
      // Critical fix: if isAuthenticated is true but no token, clear auth state
      if (isAuthenticated && !hasToken) {
        console.log('[AuthGuard] Auth state inconsistent - authenticated but no token, logging out')
        logout()
        return
      }

      // No local token -> redirect to sign-in (but avoid redirect loop)
      if (!hasToken) {
        if (!isOnSignInPage()) {
          const signInPath = computeSignInPath()
          console.log('[AuthGuard] No token, redirecting to sign-in:', signInPath)
          lastRedirect.current = signInPath
          router.navigate({ to: signInPath, replace: true })
        }
        return
      }

      // Token exists locally but auth context not yet settled -> wait
      if (hasToken && !isAuthenticated) {
        console.log('[AuthGuard] Token exists, waiting for auth verification...')
        return
      }

      // Stored token but not authenticated (session expired) -> notify + redirect
      if (!isAuthenticated) {
        if (!isOnSignInPage()) {
          toast.error('Session Expired', {
            description: 'Your session has expired. Please sign in again.',
            duration: 4000,
          })
          const signInPath = computeSignInPath()
          const redirectUrl = `${signInPath}?redirect=${encodeURIComponent(currentLocation)}`
          console.log('[AuthGuard] Session expired, redirecting to:', redirectUrl)
          lastRedirect.current = redirectUrl
          router.navigate({ to: redirectUrl, replace: true })
        }
        return
      }

      // If authenticated and on protected route, allow access
      console.log('[AuthGuard] Authenticated, allowing access to protected route')
    }

    // For public routes (like sign-in) - redirect authenticated users to their dashboard
    if (!requireAuth) {
      const hasToken = hasStoredToken()
      
      if (isAuthenticated && hasToken && company?.identifier) {
        const dashboardUrl = `/${company.identifier}/`
        if (location.pathname !== dashboardUrl && !location.pathname.startsWith(`/${company.identifier}/`)) {
          console.log('[AuthGuard] Already authenticated on public route, redirecting to dashboard:', dashboardUrl)
          lastRedirect.current = dashboardUrl
          router.navigate({ to: dashboardUrl, replace: true })
        } else {
          console.log('[AuthGuard] Already on correct tenant path, allowing access')
        }
        return
      }

      // User not authenticated on public route, allow access
      console.log('[AuthGuard] Not authenticated on public route, allowing access')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    loading,
    isAuthenticated,
    requireAuth,
    location.pathname,
    location.search,
    identifier,
    company?.identifier,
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

  // Check for identifier mismatch (manual tenant change in URL)
  if (requireAuth && isAuthenticated && company?.identifier && identifier && identifier !== company.identifier) {
    console.log('[AuthGuard] Identifier mismatch:', { url: identifier, auth: company.identifier })
    return <NotFoundError />
  }

  // For protected routes - check both stored token and auth state
  if (requireAuth) {
    const hasToken = hasStoredToken()
    
    if (!hasToken) {
      return fallback || (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="h-6 w-6 animate-spin mx-auto" />
            <p className="text-muted-foreground">Redirecting to sign in...</p>
          </div>
        </div>
      )
    }

    if (hasToken && !isAuthenticated) {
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
  }

  // For public routes - show loading while redirecting authenticated users
  if (!requireAuth && isAuthenticated && hasStoredToken() && company?.identifier) {
    const dashboardUrl = `/${company.identifier}/`
    if (location.pathname !== dashboardUrl && !location.pathname.startsWith(`/${company.identifier}/`)) {
      return fallback || (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="h-6 w-6 animate-spin mx-auto" />
            <p className="text-muted-foreground">Redirecting to dashboard...</p>
          </div>
        </div>
      )
    }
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