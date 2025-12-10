import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createCalendar } from '../api/create-calendar'
import { ICalendar } from '../types'
import { toast } from '@/lib/toast-utils'

import { useTranslation } from 'react-i18next'

export const useCreateCalendar = () => {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<ICalendar>) => createCalendar(payload),
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['calendars'], refetchType: 'active' })
      queryClient.invalidateQueries({ queryKey: ['list-calendars'], refetchType: 'active' })
      toast.success(t('calendar.calendar_added_success'), { duration: 3000 })
    },
  })
}
