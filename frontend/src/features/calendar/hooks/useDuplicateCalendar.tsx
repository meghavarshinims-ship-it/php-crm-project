import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/lib/toast-utils'
import { duplicateCalendar } from '../api/duplicate-calendar'

import { useTranslation } from 'react-i18next'

export const useDuplicateCalendar = () => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => duplicateCalendar(id),
    onSuccess: () => {
      toast.success(t('calendar.calendar_duplicated_success'), { duration: 3000 })
      // Optionally, you can add success handling here
      queryClient.invalidateQueries({ queryKey: ['calendars'], refetchType: 'active' })
      queryClient.invalidateQueries({ queryKey: ['list-calendars'], refetchType: 'active' })
    },
    onError: () => {
      toast.error(t('calendar.duplicate_calendar_failed'), { duration: 3000 })
    },
  })
}
