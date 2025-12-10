import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/lib/toast-utils'
import { toggleCalendarStatus } from '../api/toggle-calendar-status'

import { useTranslation } from 'react-i18next'

export const useToggleStatus = () => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => toggleCalendarStatus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['list-calendars'] })
      toast.success(t('calendar.calendar_status_updated'), { duration: 3000 })
    },
    onError: () => {
      toast.error(t('calendar.update_calendar_status_failed'), { duration: 3000 })
    },
  })
}
