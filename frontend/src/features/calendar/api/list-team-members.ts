import axios from 'axios'
import { TeamMemberResponse } from '../types'

type Params = {
  page: number
  limit: number
  is_active?: number
  q?: string
  name?: string
  lang?: string
}

export const listTeamMembers = async (params: Params, lang?: string) => {
  const { data } = await axios.get<TeamMemberResponse>(`/employees`, {
    params: {
      ...params,
      lang,
    },
  })
  return data
}

export const getTeamMemberById = async (id: string) => {
  const { data } = await axios.get(`/employees/${id}`)
  return data
}
