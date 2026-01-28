import { useQuery, useInfiniteQuery } from '@tanstack/react-query'
import { listFiles, ListFilesParams, listFolders } from '../api/list-files'
import { DriveResponse, DriveResponseFolder, STORAGE_PROVIDERS } from '../types'

export const useListFiles = (params?: ListFilesParams, storage?: STORAGE_PROVIDERS) => {
  return useInfiniteQuery<DriveResponse>({
    queryKey: storage ? ['list-files', storage, params] : [], // fallback key
    queryFn: ({ pageParam = 1 }) => {
      if (!storage) throw new Error('Storage not defined')
      
      const newParams = { ...params }
      if (typeof pageParam === 'string') {
         newParams.pageToken = pageParam
      } else {
         newParams.page = pageParam as number
      }
      
      return listFiles(storage, newParams)
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      // Google Drive & Dropbox Token Pagination
      if (storage === STORAGE_PROVIDERS.GOOGLE_DRIVE || storage === STORAGE_PROVIDERS.DROPBOX) {
        return lastPage.nextPageToken ?? undefined
      }

      // FilesEntry Page Pagination
      const total = lastPage.meta?.total ?? lastPage.total
      const perPage = lastPage.per_page
      const currentPage = lastPage.current_page
      
      if (!total || !perPage || !currentPage) return undefined
      
      const lastPageNum = Math.ceil(total / perPage)
      return currentPage < lastPageNum ? currentPage + 1 : undefined
    },
    enabled: !!storage, // only run if storage is defined
    staleTime: 0,
    retry: 1,
  })
}

export const useListFolders = (params?: ListFilesParams, storage?: STORAGE_PROVIDERS) => {
  return useQuery<DriveResponseFolder>({
    queryKey: storage ? ['list-folders', storage, params] : [],
    queryFn: () => {
      if (!storage) throw new Error('Storage not defined')
      return listFolders(storage, params)
    },
    enabled: !(params?.trashView ?? false),
    staleTime: 0,
    retry: 1,
  })
}

