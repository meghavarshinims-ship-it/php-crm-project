import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteFile } from '../api/delete-file'
import useStorageParam from './useStorageParam'

export function useDeleteFile(type:string) {
  const queryClient = useQueryClient()
  const { storage } = useStorageParam()

  return useMutation({
    mutationFn: (id: string) => deleteFile(storage, id),
    onSuccess: () => {
      if(type =='file'){
      queryClient.invalidateQueries({ queryKey: ['list-files'] })
      } else {
         queryClient.invalidateQueries({ queryKey: ['list-folders'] })
      }
    },
  })
}
