import { useMutation } from '@tanstack/react-query'
import { connectStorage, connectDropbox } from '../api/connect-storage'
import { STORAGE_PROVIDERS } from '../types'

export function useConnectStorage() {
  return useMutation({
    mutationFn: (provider: STORAGE_PROVIDERS) => {
      if (provider === STORAGE_PROVIDERS.DROPBOX) {
        return connectDropbox()
      }
      return connectStorage()
    },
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
