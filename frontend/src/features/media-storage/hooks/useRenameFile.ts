import { useMutation, useQueryClient } from '@tanstack/react-query'
import { renameFile } from '../api/rename-file'
import useStorageParam from './useStorageParam'

export function useRenameFile() {
  const queryClient = useQueryClient()
  const { storage } = useStorageParam()

  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      renameFile(storage, id, { name }),
    onSuccess: () => {
      // ✅ refresh the list after rename
      queryClient.invalidateQueries({ queryKey: ['list-folders'] })
    },
  })
}
