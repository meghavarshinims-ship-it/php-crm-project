import { useQuery } from '@tanstack/react-query'
import { getAvailability } from '../api/common'

export const useGetAppointment = (id: string) => {
  return useQuery({
    queryKey: ['appointment', id],
    queryFn: async () => getAvailability(id),
    enabled: !!id, // run only if params are provided
  })
}
