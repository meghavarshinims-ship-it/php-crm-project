import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteFile } from '../api/delete-file'


export const useDeleteFile = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ['delete-file'],
    mutationFn: async ({
      homes_id,
      file_id,
    }: {
      homes_id: string
      file_id: string
    }) => {
      const response = await deleteFile(homes_id, file_id)
      return response
    },
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['list-homes-files'] })
    },
  })
}
