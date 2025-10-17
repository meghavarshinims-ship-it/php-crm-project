import { useQuery } from '@tanstack/react-query'
import { getTimezone } from '../api/common'

export const useGetTimezone = () => {
  return useQuery({
    queryKey: ['user-location'],
    queryFn: async () => getTimezone(),
  })
}
