import { createFileRoute } from '@tanstack/react-router'
import CalendarView from '@/features/calendar-event'
import { withAuth } from '@/components/withAuthAccess';

const Protected = withAuth(CalendarView,'calendar.view');
export const Route = createFileRoute(
  '/$identifier/_authenticated/calendar-view/'
)({
  component: Protected,
})
