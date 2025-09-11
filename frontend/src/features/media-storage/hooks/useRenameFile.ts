import { useMutation, useQueryClient } from '@tanstack/react-query'
import { renameFile } from '../api/rename-file'

export function useRenameFile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      renameFile(id, { name }),
    onSuccess: () => {
      // ✅ refresh the list after rename
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
