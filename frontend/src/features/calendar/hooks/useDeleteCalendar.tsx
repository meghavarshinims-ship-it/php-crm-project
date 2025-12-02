import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/lib/toast-utils'
import { deleteCalendar } from '../api/delete-calendar'

export const useDeleteCalendar = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ['delete-calendar'],
    mutationFn: (id: string) => deleteCalendar(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendars'], refetchType: 'active' })
      queryClient.invalidateQueries({ queryKey: ['list-calendars'], refetchType: 'active' })
      toast.success('Calendar deleted successfully', { duration: 3000 })
    },
    onError: () => {
      toast.error('Failed to delete calendar', { duration: 3000 })
    },
  })
}
