import { useMutation } from '@tanstack/react-query'
import { connectStorage } from '../api/connect-storage'

export function useConnectStorage() {
  return useMutation({
    mutationFn: connectStorage,
    onSuccess: (data) => {
      console.log('Connected storage, got redirect URL:', data.url)
      // Example: redirect user automatically
      window.location.href = data.url
    },
    onError: (error) => {
      console.error('Failed to connect storage', error)
    },
  })
}
