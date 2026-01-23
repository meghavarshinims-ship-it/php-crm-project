import { createFileRoute } from '@tanstack/react-router'
import CalendarPage from '@/features/calendar'

import { withAuth } from '@/components/withAuthAccess';

const Protected = withAuth(CalendarPage, 'settings.calendar_master.view');

type CalendarSearch = {
  status?: string
  type?: string
  ownedBy?: string
  q?: string
  page?: number
  pageSize?: number
}

export const Route = createFileRoute('/$identifier/_authenticated/calendar/')({
  component: Protected,
  validateSearch: (search: Record<string, unknown>): CalendarSearch => {
    return {
      status: (search.status as string) || 'All',
      type: (search.type as string) || 'All',
      ownedBy: (search.ownedBy as string) || 'All',
      q: (search.q as string) || '',
      page: Number(search.page) || 1,
      pageSize: Number(search.pageSize) || 25,
    }
  },
})
