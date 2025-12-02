import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createCalendar } from '../api/create-calendar'
import { ICalendar } from '../types'
import { toast } from '@/lib/toast-utils'

export const useCreateCalendar = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<ICalendar>) => createCalendar(payload),
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['calendars'], refetchType: 'active' })
      queryClient.invalidateQueries({ queryKey: ['list-calendars'], refetchType: 'active' })
      toast.success('Calendar added successfully', { duration: 3000 })
    },
  })
}
