import { useAuth } from '@/context/AuthContext'
import { useRouter,useParams } from '@tanstack/react-router'
import { useEffect } from 'react'

export function useRequireAuth() {
  const { isAuthenticated, loading } = useAuth()
  const router = useRouter()
  const { identifier } = useParams({ strict: false })

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.navigate({ to: `/${identifier}/sign-in` })
    }
  }, [isAuthenticated, loading, router])

  return { isAuthenticated, loading }
}