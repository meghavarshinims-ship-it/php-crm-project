import axios from 'axios'
import { DriveStatusResponse } from '../types'

export const getDriveStatus = async () => {
  const { data } = await axios.get<DriveStatusResponse>('/drive-status')
  return data
}
