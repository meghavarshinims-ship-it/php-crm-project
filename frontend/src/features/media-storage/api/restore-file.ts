import axios from 'axios'
import { STORAGE_PROVIDERS } from '../types'
import { API_MAPPING } from './api-mapping'

export const restoreFile = async (storage: STORAGE_PROVIDERS, id: string) => {
  const url =
    typeof API_MAPPING.RESTORE_FILE[storage] === 'function'
      ? API_MAPPING.RESTORE_FILE[storage](id)
      : ''
  const { data } = await axios.post(url)
  return data
}
