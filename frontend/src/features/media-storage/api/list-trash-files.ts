import axios from 'axios'
import { TrashFilesResponse } from '../types'
import { ListFilesParams } from './list-files'

export const listTrashFiles = async (params: ListFilesParams = {}) => {
  const { data } = await axios.get<TrashFilesResponse>(`/drive-trash`, {
    params: {
      per_page: 100,
      ...params,
    },
  })

  return data
}
