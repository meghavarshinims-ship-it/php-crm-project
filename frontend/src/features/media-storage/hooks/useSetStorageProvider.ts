import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { setStorageProvider } from '../api/set-storage-provider'
import { STORAGE_PROVIDERS } from '../types'

export interface DriveStatusResponse {
  message: string
  status: {
    connected: boolean
    provider: STORAGE_PROVIDERS // or STORAGE_PROVIDERS if you want to tie to your enum
  }
}

export const useSetStorageProvider = () => {
  const queryClient = useQueryClient() // ✅ grab the existing client
  const router = useRouter()

  return useMutation({
    mutationFn: setStorageProvider,
    onSuccess: (data: DriveStatusResponse) => {
      queryClient.invalidateQueries({ queryKey: ['drive-status'] })
      router.navigate({
        from: '/$identifier/media-storage',
        // @ts-ignore
        search: (old) => ({
          ...old,
          storage: data?.status?.provider,
        }),
      })

      // queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
