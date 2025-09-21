import { useQuery } from '@tanstack/react-query'
import { listTeamMembers } from '../api/list-team-members'

type ListTeamMemberParams = {
  page?: number
  limit?: number
  q: string
}

export const useListTeamMembers = ({
  page = 1,
  limit = 10,
  q,
}: ListTeamMemberParams) => {
  return useQuery({
    queryKey: ['list-calendars', page, limit, q],
    queryFn: () => listTeamMembers({ page, limit, q }),
    staleTime: 1000 * 60, // optional: cache for 1 min
  })
}
