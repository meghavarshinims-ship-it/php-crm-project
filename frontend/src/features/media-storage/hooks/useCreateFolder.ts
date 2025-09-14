import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { createFolder } from '../api/create-folder'

export function useCreateFolder() {
  const queryClient = useQueryClient()
  const { storage } = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })

  return useMutation({
    mutationFn: ({ name, parentId }: { name: string; parentId?: string }) =>
      createFolder(storage, name, parentId),
    onSuccess: () => {
      // ✅ refresh the list after folder creation
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
