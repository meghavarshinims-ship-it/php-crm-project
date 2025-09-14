import axios from 'axios'
import { STORAGE_PROVIDERS } from '../types'
import { API_MAPPING } from './api-mapping'

export async function renameFile(
  storage: STORAGE_PROVIDERS,
  id: string,
  payload: { name: string }
) {
  const url =
    typeof API_MAPPING.RENAME_FOLDER[storage] === 'function'
      ? API_MAPPING.RENAME_FOLDER[storage](id)
      : API_MAPPING.RENAME_FOLDER[storage]
  const { data } = await axios.put(`${url}`, payload)
  return data
}
