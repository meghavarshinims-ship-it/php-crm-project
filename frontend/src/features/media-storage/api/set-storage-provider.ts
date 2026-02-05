import axios from 'axios'
import { STORAGE_PROVIDERS } from '../types'

export const setStorageProvider = async (provider: STORAGE_PROVIDERS) => {
  const { data } = await axios.post(`/drive-provider`, {
    provider,
  })

  return data
}


export const disconnectDriveProvider = async (provider: STORAGE_PROVIDERS) => {
  const res = await axios.post("/drive-disconnect", { provider });
  return res.data;
};