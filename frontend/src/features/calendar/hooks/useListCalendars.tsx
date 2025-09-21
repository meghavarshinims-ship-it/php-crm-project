import { useQuery } from '@tanstack/react-query'
import { listCalendar } from '../api/list-calendar'

type UseCalendarParams = {
  page: number
  limit: number
  status?: string
  type?: string
  ownedBy?: string
  q?: string
}

export const useListCalendars = ({
  page,
  limit,
  status,
  type,
  ownedBy,
  q,
}: UseCalendarParams) => {
  return useQuery({
    queryKey: ['list-calendars', page, limit, status, type, ownedBy, q],
    queryFn: () => listCalendar({ page, limit, status, type, ownedBy, q }),
    staleTime: 1000 * 60, // optional: cache for 1 min
  })
}
