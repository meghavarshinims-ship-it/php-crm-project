import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { restoreFile } from '../api/restore-file'

export const useRestoreFile = () => {
  const queryClient = useQueryClient()
  const { storage } = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })

  return useMutation({
    mutationFn: (id: string) => restoreFile(storage, id),
    onSuccess: () => {
      // ✅ Invalidate or refetch queries after restore
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
    onError: (error) => {
      console.error('Failed to restore file:', error)
    },
  })
}
