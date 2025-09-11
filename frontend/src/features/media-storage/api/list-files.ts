import axios from 'axios'
import { DriveResponse } from '../types'

export type ListFilesParams = {
  folder?: string
  search?: string
  sort_by?: string
  sort_direction?: 'asc' | 'desc'
  page?: number
  per_page?: number
  pageToken?: string | undefined | null
}

export const listFiles = async (
  params?: ListFilesParams
): Promise<DriveResponse> => {
  const { data } = await axios.get<DriveResponse>('/drive-list', {
    params,
  })
  return data
}
