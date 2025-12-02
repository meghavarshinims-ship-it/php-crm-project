import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/lib/toast-utils'
import { archiveCalendar } from '../api/archive-calendar'

export const useArchieveCalendar = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => archiveCalendar(id),
    onSuccess: () => {
      // Optionally, you can add success handling here
      queryClient.invalidateQueries({
        queryKey: ['list-calendars'],
        refetchType: 'active',
      })
      toast.success('Calendar archived successfully', { duration: 3000 })
    },
    onError: () => {
      toast.error('Failed to archive calendar', { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ['list-calendars'] })
    },
  })
}
