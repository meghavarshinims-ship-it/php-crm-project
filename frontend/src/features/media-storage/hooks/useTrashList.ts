import { useInfiniteQuery } from '@tanstack/react-query'
import { listTrashFiles } from '../api/list-trash-files'
import { TrashFilesResponse, STORAGE_PROVIDERS } from '../types'
import { ListFilesParams } from '../api/list-files'

export function useTrashFiles(storage?: STORAGE_PROVIDERS) {
  return useInfiniteQuery<TrashFilesResponse>({
    queryKey: ['trash-files', storage],
    queryFn: ({ pageParam = 1 }) => {
       const params: ListFilesParams = {}
       if (typeof pageParam === 'string') {
          params.pageToken = pageParam
       } else {
          params.page = pageParam as number
       }
       return listTrashFiles(params)
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      // Dropbox Token Pagination
      if (storage === STORAGE_PROVIDERS.DROPBOX) {
          return lastPage.nextPageToken ?? undefined
      }

      if (lastPage.nextPageToken) return lastPage.nextPageToken
      
      // Fallback
      return undefined
    },
    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
  })
}
