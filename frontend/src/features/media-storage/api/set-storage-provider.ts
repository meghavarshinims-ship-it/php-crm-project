import axios from 'axios'
import { STORAGE_PROVIDERS } from '../types'

export const setStorageProvider = async (provider: STORAGE_PROVIDERS) => {
  const { data } = await axios.post(`/drive-provider`, {
    provider,
  })

  return data
}


export const disconnectDriveProvider = async () => {
  const res = await axios.post("/drive-disconnect");
  return res.data;
};