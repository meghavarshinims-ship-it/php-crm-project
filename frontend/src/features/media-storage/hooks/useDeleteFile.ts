import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteFile } from '../api/delete-file'

export function useDeleteFile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteFile(id),
    onSuccess: () => {
      // ✅ refresh the list after rename
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
