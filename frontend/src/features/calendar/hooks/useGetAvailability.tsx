import { useQuery } from '@tanstack/react-query'
import { getAppointmentAvailability } from '../api/get-calendar-availability'

export const useGetAvailability = (calendarId: string, date?: string) => {
  return useQuery({
    queryKey: ['availability', calendarId, date],
    queryFn: async () => {
      return await getAppointmentAvailability(calendarId, date)
    },
    enabled: !!calendarId, // run only if params are provided
    placeholderData: (prev) => prev,
  })
}
