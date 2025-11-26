import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { uploadFile } from '../api/upload-file'
import { STORAGE_PROVIDERS } from '../types'

export function useUploadFile() {
  const queryClient = useQueryClient()

  const { storage } = useParams({
    from: '/$identifier/_authenticated/media-storage/$storage/$folderId/',
  })

  const parsedStorage = storage
    ?.toUpperCase()
    .replace(/-/g, '_') as STORAGE_PROVIDERS

  return useMutation({
    mutationFn: (payload: FormData) => uploadFile(parsedStorage, payload),
    onSuccess: () => {
      
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
