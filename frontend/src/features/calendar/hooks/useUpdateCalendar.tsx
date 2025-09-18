import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateCalendar } from '../api/update-calendar'
import { ICalendar } from '../types'

export const useUpdateCalendar = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      calendarId,
      updatedData,
    }: {
      calendarId: string
      updatedData: Partial<ICalendar>
    }) => updateCalendar(calendarId, updatedData),
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['list-calendars'] })
    },
  })
}
