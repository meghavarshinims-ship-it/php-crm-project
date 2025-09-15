import axios from 'axios'
import { STORAGE_PROVIDERS } from '../types'
import { API_MAPPING } from './api-mapping'

export const deleteFile = async (storage: STORAGE_PROVIDERS, id: string) => {
  const url =
    typeof API_MAPPING.DELETE_FILE[storage] === 'function'
      ? API_MAPPING.DELETE_FILE[storage](id)
      : API_MAPPING.DELETE_FILE[storage]
  const { data } = await axios.delete(url)
  return data
}

export const deletePermanent = async (
  storage: STORAGE_PROVIDERS,
  id: string
) => {
  const url =
    typeof API_MAPPING.HARD_DELETE_FILE[storage] === 'function'
      ? API_MAPPING.HARD_DELETE_FILE[storage](id)
      : API_MAPPING.HARD_DELETE_FILE[storage]
  const { data } = await axios.delete(url)
  return data
}
