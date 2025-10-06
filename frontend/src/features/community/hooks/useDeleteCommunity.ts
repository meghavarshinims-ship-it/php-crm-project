// hooks/useDeleteCommunity.ts
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteCommunity } from '../api/list-community'

export default function useDeleteCommunity() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => deleteCommunity(id),
    onSuccess: () => {
      // Refresh the list after deletion
      queryClient.invalidateQueries({ queryKey: ['list-community'] })
    },
  })
}
