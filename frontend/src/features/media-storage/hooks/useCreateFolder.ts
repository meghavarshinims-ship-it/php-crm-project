import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFolder } from '../api/create-folder'

export function useCreateFolder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ name, parentId }: { name: string; parentId?: string }) =>
      createFolder(name, parentId),
    onSuccess: () => {
      // ✅ refresh the list after folder creation
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
