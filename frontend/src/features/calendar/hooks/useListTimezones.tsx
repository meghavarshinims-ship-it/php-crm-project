import { useQuery } from '@tanstack/react-query'
import { listTimezones } from '../api/list-timezone'

export const useListTimezones = (params: any) => {
  return useQuery({
    queryKey: ['timezones', params],
    queryFn: async () => listTimezones(params),
  })
}
