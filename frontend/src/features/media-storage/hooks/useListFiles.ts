import { useQuery } from '@tanstack/react-query'
import { listFiles, ListFilesParams } from '../api/list-files'
import { DriveResponse } from '../types'

export const useListFiles = (params?: ListFilesParams) => {
  return useQuery<DriveResponse>({
    queryKey: ['list-files', params], // cache per param set
    queryFn: () => listFiles(params),
    staleTime: 1000 * 60, // 1 minute
    retry: 1,
  })
}
