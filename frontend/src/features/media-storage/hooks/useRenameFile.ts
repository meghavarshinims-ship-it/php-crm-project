import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { renameFile } from '../api/rename-file'

export function useRenameFile() {
  const queryClient = useQueryClient()
  const { storage } = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })

  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      renameFile(storage, id, { name }),
    onSuccess: () => {
      // ✅ refresh the list after rename
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
  })
}
