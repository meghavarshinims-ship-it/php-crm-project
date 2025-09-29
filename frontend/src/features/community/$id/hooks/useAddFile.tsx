import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addFile } from '../../api/add-file'

export const useAddFile = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ['add-file'],
    mutationFn: async ({
      id,
      data,
      fileId,
    }: {
      id: string
      data: FormData
      fileId?: string
    }) => {
      const response = await addFile(id, data, fileId)

      return response
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['list-community-files'] })
    },
  })
}
