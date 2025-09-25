import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { listFiles, ListFilesParams } from '../api/list-files'
import { DriveResponse } from '../types'

export const useListFiles = (params?: ListFilesParams) => {
  const queryClient = useQueryClient()
  const { storage } = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })

  useEffect(() => {
    if (storage) {
      queryClient.cancelQueries({ queryKey: ['list-files'] })
    }
  }, [storage])

  console.log(params)
  return useQuery<DriveResponse>({
    queryKey: storage ? ['list-files', storage, params] : [], // 👈 empty key when undefined
    queryFn: () => listFiles(storage!, params),
    enabled: !!storage, // 👈 don’t run until storage is ready
    staleTime: 1000 * 60, // 1 minute
    retry: 1,
  })
}
