import axios from 'axios'
import { CommunityResponse } from '../types'

type Params = {
  page: number
  q?: string
  status?: string
}

export const listCommunity = async (params: Params) => {
  const { data } = await axios.get<CommunityResponse>('/communities', {
    params: {
      status_id: params?.status?.trim().length ? params.status : undefined,
      name: params?.q?.trim().length ? params.q : undefined,
      page:params.page,
      limit: 10,
    },
  })

  return data
}
