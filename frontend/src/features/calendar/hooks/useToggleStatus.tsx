import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/lib/toast-utils'
import { toggleCalendarStatus } from '../api/toggle-calendar-status'

export const useToggleStatus = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => toggleCalendarStatus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['list-calendars'] })
      toast.success('Calendar status updated', { duration: 3000 })
    },
    onError: () => {
      toast.error('Failed to update calendar status', { duration: 3000 })
    },
  })
}
