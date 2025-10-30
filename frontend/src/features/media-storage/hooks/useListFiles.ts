import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { listFiles, ListFilesParams } from '../api/list-files'
import { DriveResponse } from '../types'
import useStorageParam from './useStorageParam'

export const useListFiles = (params?: ListFilesParams) => {
  const queryClient = useQueryClient()
  const { storage, currentFolder } = useStorageParam()

  useEffect(() => {
    if (storage) {
      queryClient.cancelQueries({ queryKey: ['list-files'] })
    }
  }, [storage])

  console.log(params)
  return useQuery<DriveResponse>({
    queryKey: storage ? ['list-files', storage, params, currentFolder] : [], // 👈 empty key when undefined
    queryFn: () =>
      listFiles(storage, {
        ...params,
        folder: currentFolder || undefined,
      }),
    enabled: !!storage, // 👈 don’t run until storage is ready
    staleTime: 1000 * 60, // 1 minute
    retry: 1,
  })
}
