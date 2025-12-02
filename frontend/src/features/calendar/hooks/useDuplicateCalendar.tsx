import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/lib/toast-utils'
import { duplicateCalendar } from '../api/duplicate-calendar'

export const useDuplicateCalendar = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => duplicateCalendar(id),
    onSuccess: () => {
      toast.success('Calendar duplicated successfully', { duration: 3000 })
      // Optionally, you can add success handling here
      queryClient.invalidateQueries({ queryKey: ['calendars'], refetchType: 'active' })
      queryClient.invalidateQueries({ queryKey: ['list-calendars'], refetchType: 'active' })
    },
    onError: () => {
      toast.error('Failed to duplicate calendar', { duration: 3000 })
    },
  })
}
