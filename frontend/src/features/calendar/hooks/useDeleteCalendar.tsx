import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/lib/toast-utils'
import { deleteCalendar } from '../api/delete-calendar'

import { useTranslation } from 'react-i18next'

export const useDeleteCalendar = () => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ['delete-calendar'],
    mutationFn: (id: string) => deleteCalendar(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendars'], refetchType: 'active' })
      queryClient.invalidateQueries({ queryKey: ['list-calendars'], refetchType: 'active' })
      toast.success(t('calendar.calendar_deleted_success'), { duration: 3000 })
    },
    onError: () => {
      toast.error(t('calendar.delete_calendar_failed'), { duration: 3000 })
    },
  })
}
