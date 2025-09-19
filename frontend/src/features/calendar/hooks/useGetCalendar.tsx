import { useQuery } from '@tanstack/react-query'
import { getCalendar } from '../api/get-calendar'

export const useGetCalendar = (id: string) => {
  return useQuery({
    queryKey: ['calendars', id],
    queryFn: () => getCalendar(id),
    refetchOnMount: true,
    // staleTime: 1000 * 60, // optional: cache for 1 min
  })
}
