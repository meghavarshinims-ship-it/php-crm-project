import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createCalendar } from '../api/create-calendar'
import { ICalendar } from '../types'

export const useCreateCalendar = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<ICalendar>) => createCalendar(payload),
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['list-calendars'] })
    },
  })
}
