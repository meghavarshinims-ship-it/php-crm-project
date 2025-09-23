import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateAvailability } from '../api/update-availability'
import { ICalendar } from '../types'

export const useUpdateAvailability = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      calendarId,
      updatedData,
    }: {
      calendarId: string
      updatedData: Partial<ICalendar>
    }) => updateAvailability(calendarId, updatedData),
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['list-calendars'] })
    },
  })
}
