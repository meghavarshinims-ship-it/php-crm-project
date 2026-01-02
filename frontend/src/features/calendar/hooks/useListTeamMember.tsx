import { useQuery } from '@tanstack/react-query'
import { listTeamMembers } from '../api/list-team-members'

type ListTeamMemberParams = {
  page?: number
  limit?: number
  q: string
  lang?: string
}

export const useListTeamMembers = ({
  page = 1,
  limit = 10,
  q,
  lang,
}: ListTeamMemberParams) => {
  return useQuery({
    queryKey: ['list-calendars', page, limit, q, lang],
    queryFn: () => listTeamMembers({ page, limit, q, lang }),
    staleTime: 1000 * 60, // optional: cache for 1 min
  })
}
