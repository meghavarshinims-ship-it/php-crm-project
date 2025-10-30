import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteFile } from '../api/delete-file'
import useStorageParam from './useStorageParam'

export function useDeleteFile() {
  const queryClient = useQueryClient()
  const { storage } = useStorageParam()

  return useMutation({
    mutationFn: (id: string) => deleteFile(storage, id),
    onSuccess: () => {
      // ✅ refresh the list after rename
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
