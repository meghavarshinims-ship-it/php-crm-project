import axios from 'axios'
import { FileItem } from '../types'

type Params = {
  community_id: string
}

export const listFiles = async (params: Params) => {
  const { data } = await axios.get<{ data: FileItem[] }>(
    `/community-file-management/${params.community_id}/files`
  )

  return data
}
