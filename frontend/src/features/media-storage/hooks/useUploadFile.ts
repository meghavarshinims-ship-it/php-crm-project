import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { uploadFile } from '../api/upload-file'

export function useUploadFile() {
  const queryClient = useQueryClient()
  const { storage } = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })

  return useMutation({
    mutationFn: (payload: FormData) => uploadFile(storage, payload),
    onSuccess: () => {
      // ✅ refresh list after upload
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
