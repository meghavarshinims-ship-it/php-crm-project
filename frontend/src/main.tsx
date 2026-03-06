// src/main.tsx
import { StrictMode } from 'react'
import "./i18n";  // ✅ initialization runs here

import ReactDOM from 'react-dom/client'
import { AxiosError } from 'axios'
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { toast } from '@/lib/toast-utils'
import { handleServerError } from '@/utils/handle-server-error'
import { FontProvider } from './context/font-context'
import { ThemeProvider } from './context/theme-context'
import { AuthProvider } from './context/AuthContext'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'

// Generated Routes
import { routeTree } from './routeTree.gen'
//const { identifier } = useParams({ strict: false })
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (import.meta.env.DEV) console.log({ failureCount, error })

        if (failureCount >= 0 && import.meta.env.DEV) return false
        if (failureCount > 3 && import.meta.env.PROD) return false

        return !(
          error instanceof AxiosError &&
          [401, 403].includes(error.response?.status ?? 0)
        )
      },
      refetchOnWindowFocus: import.meta.env.PROD,
      staleTime: 10 * 1000, // 10s
    },
    mutations: {
      onError: (error) => {
        handleServerError(error)

        if (error instanceof AxiosError) {
          if (error.response?.status === 304) {
            toast.error('Content not modified!', { duration: 3000 })
          }
        }
      },
    },
  },
  queryCache: new QueryCache({
    onError: (error) => {
      if (error instanceof AxiosError) {
        if (error.response?.status === 401) {
          // Let AuthContext handle 401 errors - don't duplicate logic here
          // The axios interceptor in api.ts will clear localStorage
          // AuthGuard will handle the redirect
        }
        if (error.response?.status === 500) {
          toast.error(error.message || 'Internal Server Error!', { duration: 3000 });
          //router.navigate({ to: `/${identifier}/500` })

        }
        if (error.response?.status === 403) {
          toast.error('Access Forbidden!', { duration: 3000 });

          //router.navigate({ to: `/${identifier}/forbidden` })
        }
      }
    },
  }),
})

import NotFoundError from '@/features/errors/not-found-error'

// Create a new router instance
const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
  defaultNotFoundComponent: NotFoundError,
})

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

// Render the app
const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ThemeProvider defaultTheme='light' storageKey='vite-ui-theme'>
            <FontProvider>
              <HelmetProvider>
                <RouterProvider router={router} />
              </HelmetProvider>
            </FontProvider>
          </ThemeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </StrictMode>
  )
}

//npx @tanstack/router-cli generate