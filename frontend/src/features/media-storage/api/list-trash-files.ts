import axios from 'axios'
import { TrashFilesResponse } from '../types'

export const listTrashFiles = async () => {
  const { data } = await axios.get<TrashFilesResponse>(`/drive-trash`, {
    params: {
      per_page: 100,
    },
  })

  return data
}
