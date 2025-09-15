import axios from 'axios'
import { STORAGE_PROVIDERS } from '../types'
import { API_MAPPING } from './api-mapping'

export const createFolder = async (
  storage: STORAGE_PROVIDERS,
  name: string,
  parentId?: string
) => {
  const { data } = await axios.post(API_MAPPING.ADD_FOLDER[storage] as string, {
    name,
    parent_id: parentId,
  })
  return data
}
