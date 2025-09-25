import axios from 'axios'
import { STORAGE_PROVIDERS } from '../types'
import { API_MAPPING } from './api-mapping'

export const uploadFile = async (
  provider: STORAGE_PROVIDERS,
  payload: FormData
) => {
  const { data } = await axios.post(
    API_MAPPING.ADD_FILE[provider] as string,
    payload
  )
  return data
}
