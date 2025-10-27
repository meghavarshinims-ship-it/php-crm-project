import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteFile } from '../../api/delete-file'

export const useDeleteFile = (type: string, setPage?: (p: number) => void) => {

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
    onSuccess: () => {

      if (setPage) setPage(1)

      queryClient.invalidateQueries({ queryKey: ['list-community-files'] })
    },
  })
}
