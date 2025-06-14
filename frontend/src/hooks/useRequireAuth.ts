import { useAuth } from '@/context/AuthContext'
import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'

export function useRequireAuth() {
  const { isAuthenticated, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.navigate({ to: '/sign-in' })
    }
  }, [isAuthenticated, loading, router])

  return { isAuthenticated, loading }
}