import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { deleteFile } from '../api/delete-file'

export function useDeleteFile() {
  const queryClient = useQueryClient()
  const { storage } = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })

  return useMutation({
    mutationFn: (id: string) => deleteFile(storage, id),
    onSuccess: () => {
      // ✅ refresh the list after rename
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
