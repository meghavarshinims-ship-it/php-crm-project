import axios from 'axios'
import { STORAGE_PROVIDERS } from '../types'

export const setStorageProvider = async (provider: STORAGE_PROVIDERS) => {
  const { data } = await axios.post(`/drive-provider`, {
    provider,
  })

  return data
}
