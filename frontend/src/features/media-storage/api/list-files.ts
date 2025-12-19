import axios from 'axios'
import { DriveResponse, STORAGE_PROVIDERS,DriveResponseFolder } from '../types'
import { API_MAPPING } from './api-mapping'

export type ListFilesParams = {
  folder?: string
  search?: string
  sort_by?: string
  sort_direction?: 'asc' | 'desc'
  page?: number
  per_page?: number
  pageToken?: string | undefined | null
  trashView?: boolean | undefined,
  lang?: string
}

export const listFiles = async (
  storage: STORAGE_PROVIDERS,
  params?: ListFilesParams
) => {

  if (params?.trashView) {
    const { data } = await axios.get<DriveResponse>(
      API_MAPPING.TRASH_LIST[storage] as string,
      {
        params,
      }
    )
    return data
  }
  const { data } = await axios.get<DriveResponse>(
    API_MAPPING.LIST_FILES[storage] as string,
    {
      params,
    }
  )
  return data
}


export const listFolders = async (
  storage: STORAGE_PROVIDERS,
  params?: ListFilesParams
) => {
  const { data } = await axios.get<DriveResponseFolder>(
    API_MAPPING.LIST_FILES[storage]+'-folder' as string,
    {
      params,
    }
  )
  return data
}
