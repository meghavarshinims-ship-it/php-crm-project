import axios from 'axios'
import { TeamMemberResponse } from '../types'

type Params = {
  page: number
  limit: number
  q: string
}

export const listTeamMembers = async (params: Params) => {
  const { data } = await axios.get<TeamMemberResponse>(`/employees`, {
    params,
  })
  return data
}
