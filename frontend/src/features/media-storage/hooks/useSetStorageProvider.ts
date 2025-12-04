import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useNavigate } from '@tanstack/react-router'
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
   const navigate = useNavigate()
     const { identifier } = useParams({
       from: "/$identifier/_authenticated/media-storage/$storage/$folderId/",
     })
  
  return useMutation({
    mutationFn: setStorageProvider,
    onSuccess: (data: DriveStatusResponse) => {
      queryClient.invalidateQueries({ queryKey: ['drive-status'] })

      navigate({
              to: `/${identifier}/media-storage/${data.status.provider.toLowerCase().replace('-', '_')}/home`,
      })

    },
  })
}
