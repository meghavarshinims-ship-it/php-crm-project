import axios from 'axios'
import { STORAGE_PROVIDERS } from '../types'
import { API_MAPPING } from './api-mapping'

export const downloadFile = async (provider: STORAGE_PROVIDERS, id: string) => {
  const url =
    typeof API_MAPPING.DOWNLOAD_FILE[provider] === 'function'
      ? API_MAPPING.DOWNLOAD_FILE[provider](id)
      : ''
  const { data } = await axios.get(url, {
    responseType: 'blob',
  })

  return data
}
