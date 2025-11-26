import { useQuery } from '@tanstack/react-query'
import { listFiles, ListFilesParams, listFolders } from '../api/list-files'
import { DriveResponse, DriveResponseFolder, STORAGE_PROVIDERS } from '../types'

export const useListFiles = (params?: ListFilesParams, storage?: STORAGE_PROVIDERS) => {
  return useQuery<DriveResponse>({
    queryKey: storage ? ['list-files', storage, params] : [], // fallback key
    queryFn: () => {
      if (!storage) throw new Error('Storage not defined')
      return listFiles(storage, params)
    },
    enabled: !!storage, // only run if storage is defined
    staleTime: 1000 * 60,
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
    staleTime: 1000 * 60,
    retry: 1,
  })
}

