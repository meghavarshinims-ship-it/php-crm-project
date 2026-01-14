import axios from 'axios'
import { TeamMemberResponse } from '../types'

type Params = {
  page: number
  limit: number
  is_active?: number
  q?: string
  name?: string
  lang?: string
  appointment_count?: boolean | number
}

export const listTeamMembers = async (params: Params,sort_by = "asc",) => {
  const { data } = await axios.get<TeamMemberResponse>(`/employees`, {
    params: {
      ...params,
      sort_by,
    },
  })
  return data
}

export const listTeamMembersDropdown = async (params: Params,sort_by = "asc",) => {
  const { data } = await axios.get<TeamMemberResponse>(`/employees_dropdown`, {
    params: {
      ...params,
      sort_by,
    },
  })
  return data
}

export const getTeamMemberById = async (id: string) => {
  const { data } = await axios.get(`/employees/${id}`)
  return data
}
