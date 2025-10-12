import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteFile } from '../../api/delete-file'

export const useDeleteFile = (type:string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ['delete-file'],
    mutationFn: async ({
      community_id,
      file_id,
    }: {
      community_id: string
      file_id: string
    }) => {
      const response = await deleteFile(type,community_id, file_id)
      return response
    },
    onSuccess: (_data, variables) => {
      const { community_id } = variables
      // Invalidate and refetch the files list for this community
      queryClient.invalidateQueries({ queryKey: ['list-community-files', type,community_id,1] })
    },
  })
}
