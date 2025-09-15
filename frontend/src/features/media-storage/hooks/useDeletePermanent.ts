import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { deletePermanent } from '../api/delete-file'

export function useDeletePermanent() {
  const queryClient = useQueryClient()
  const { storage } = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })

  return useMutation({
    mutationFn: (id: string) => deletePermanent(storage, id),
    onSuccess: () => {
      // ✅ refresh related queries
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
    },
    onError: (error) => {
      console.error('Failed to delete permanently:', error)
    },
  })
}
