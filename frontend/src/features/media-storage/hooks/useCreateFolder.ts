import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFolder } from '../api/create-folder'
import useStorageParam from './useStorageParam'

export function useCreateFolder() {
  const queryClient = useQueryClient()
  const { storage } = useStorageParam()

  return useMutation({
    mutationFn: ({ name, parentId }: { name: string; parentId?: string }) =>
      createFolder(storage, name, parentId),
    onSuccess: () => {
      // ✅ refresh the list after folder creation
      queryClient.invalidateQueries({ queryKey: ['list-folders'] })
    },
  })
}
