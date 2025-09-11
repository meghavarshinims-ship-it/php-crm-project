import { useQuery } from '@tanstack/react-query'
import { listTrashFiles } from '../api/list-trash-files'
import { TrashFilesResponse } from '../types'

export function useTrashFiles() {
  return useQuery<TrashFilesResponse>({
    queryKey: ['trash-files'],
    queryFn: listTrashFiles,
    staleTime: 1000 * 60, // 1 min caching
    refetchOnWindowFocus: false,
  })
}
