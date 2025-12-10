import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/lib/toast-utils'
import { archiveCalendar } from '../api/archive-calendar'

import { useTranslation } from 'react-i18next'

export const useArchieveCalendar = () => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => archiveCalendar(id),
    onSuccess: () => {
      // Optionally, you can add success handling here
      queryClient.invalidateQueries({
        queryKey: ['list-calendars'],
        refetchType: 'active',
      })
      toast.success(t('calendar.calendar_archived_success'), { duration: 3000 })
    },
    onError: () => {
      toast.error(t('calendar.archive_calendar_failed'), { duration: 3000 })
      queryClient.invalidateQueries({ queryKey: ['list-calendars'] })
    },
  })
}
