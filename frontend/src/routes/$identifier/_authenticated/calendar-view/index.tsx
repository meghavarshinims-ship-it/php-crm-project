import { createFileRoute } from '@tanstack/react-router'
// import CalendarView from '@/features/calendar-event'
import { withAuth } from '@/components/withAuthAccess'
import CalendarViewV2 from '@/features/calendar-event-v2'

const Protected = withAuth(CalendarViewV2, 'calendar.view')
export const Route = createFileRoute(
  '/$identifier/_authenticated/calendar-view/'
)({
  component: Protected,
})
