import { useQuery } from '@tanstack/react-query'
import { shareCalendar } from '../api/share-calendar'

export const useShareCalendar = (id?: string) => {
  return useQuery({
    queryKey: ['share-calendar', id],
    queryFn: () => shareCalendar(id),
    enabled: !!id,
  })
}
