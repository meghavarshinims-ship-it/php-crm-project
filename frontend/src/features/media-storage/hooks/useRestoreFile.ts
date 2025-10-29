import { useMutation, useQueryClient } from '@tanstack/react-query'
import { restoreFile } from '../api/restore-file'
import useStorageParam from './useStorageParam'

export const useRestoreFile = () => {
  const queryClient = useQueryClient()
  const { storage } = useStorageParam()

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
