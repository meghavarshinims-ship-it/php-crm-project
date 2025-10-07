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
     status_id: params?.status && params.status.trim().toLowerCase() !== 'all' 
  ? params.status 
  : undefined,

      name: params?.q?.trim().length ? params.q : undefined,
      page:params.page,
      limit: 10,
    },
  })

  return data
}


export const deleteCommunity = async (id: number) => {
  const { data } = await axios.delete(`/communities/${id}`)
  return data
}
