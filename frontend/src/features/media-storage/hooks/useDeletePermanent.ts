import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deletePermanent } from '../api/delete-file'
import useStorageParam from './useStorageParam'

export function useDeletePermanent() {
  const queryClient = useQueryClient()
  const { storage } = useStorageParam()

  return useMutation({
    mutationFn: (id: string) => deletePermanent(storage, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
       queryClient.invalidateQueries({ queryKey: ['list-folders'] })
    },
    onError: (error) => {
      console.error('Failed to delete permanently:', error)
    },
  })
}
