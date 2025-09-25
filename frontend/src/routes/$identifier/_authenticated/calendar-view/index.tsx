import { createFileRoute } from '@tanstack/react-router'
import CalendarView from '@/features/calendar-event'

export const Route = createFileRoute(
  '/$identifier/_authenticated/calendar-view/'
)({
  component: CalendarView,
})
