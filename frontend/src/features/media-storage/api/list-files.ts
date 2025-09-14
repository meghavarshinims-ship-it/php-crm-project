import axios from 'axios'
import { useMediaStorage } from '../context/media-storage-context'
import { DriveResponse, STORAGE_PROVIDERS } from '../types'
import { API_MAPPING } from './api-mapping'

export type ListFilesParams = {
  folder?: string
  search?: string
  sort_by?: string
  sort_direction?: 'asc' | 'desc'
  page?: number
  per_page?: number
  pageToken?: string | undefined | null
  trashView?: boolean | undefined
}

export const listFiles = async (
  storage: STORAGE_PROVIDERS,
  params?: ListFilesParams
): Promise<DriveResponse> => {
  if (params?.trashView) {
    const { data } = await axios.get<DriveResponse>(
      API_MAPPING.TRASH_LIST[storage],
      {
        params,
      }
    )
    return data
  }
  const { data } = await axios.get<DriveResponse>(
    API_MAPPING.LIST_FILES[storage],
    {
      params,
    }
  )
  return data
}
