import { useMutation, useQueryClient } from '@tanstack/react-query'
import { uploadFile } from '../api/upload-file'

export function useUploadFile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: FormData) => uploadFile(payload),
    onSuccess: () => {
      // ✅ refresh list after upload
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
