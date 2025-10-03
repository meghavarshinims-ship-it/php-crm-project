import axios from 'axios'
import { StatusResponse } from '../../types'

export const listStatus = async () => {
  const { data } = await axios.get<StatusResponse>('/statuses', {
    params: {
      limit: 100,
    },
  })
  return data
}
