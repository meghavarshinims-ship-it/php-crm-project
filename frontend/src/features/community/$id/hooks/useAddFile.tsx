import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addFile } from '../../api/add-file'

export const useAddFile = (type:string) => {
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
      
      const response = await addFile(id, type, data, fileId)

      return response
    },
      onSuccess: (_data, variables) => {
      const { id } = variables

        queryClient.invalidateQueries({ queryKey: ['list-community-files', type, id, 1] })
      
    },
  })
}
