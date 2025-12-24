import { useQuery } from '@tanstack/react-query'
import { listTimezones } from '../api/list-timezone'

export const useListTimezones = (params: any, lang: string) => {
  return useQuery({
    queryKey: ['timezones', params, lang],
    queryFn: async () => listTimezones(params, lang),
  })
}
