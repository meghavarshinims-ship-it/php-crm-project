import { useQuery } from '@tanstack/react-query'
import { listCalendar } from '../api/list-calendar'

type UseCalendarParams = {
  page: number
  limit: number
  status?: string
  type?: string
  team_member_id?: string
  q?: string
  lang?: string
}

export const useListCalendars = ({
  page,
  limit,
  status,
  type,
  team_member_id,
  q,
  lang
}: UseCalendarParams) => {
  return useQuery({
    queryKey: ['list-calendars', page, limit, status, type, team_member_id, q, lang],
    queryFn: () =>
      listCalendar({
        page,
        limit,
        status,
        type,
        team_member: team_member_id,
        custom_url: q,
        lang
      }),
    staleTime: 1000 * 60, // optional: cache for 1 min
  })
}
