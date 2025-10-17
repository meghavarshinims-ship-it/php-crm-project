import { useQuery } from '@tanstack/react-query'
import { getAppointmentAvailability } from '../api/get-calendar-availability'

export const useGetAvailability = (
  calendarId: string,
  date?: string,
  timezone?: string
) => {
  return useQuery({
    queryKey: ['availability', calendarId, date, timezone],
    queryFn: async () => {
      return await getAppointmentAvailability(calendarId, date, timezone)
    },
    enabled: !!calendarId, // run only if params are provided
    placeholderData: (prev) => prev,
  })
}
