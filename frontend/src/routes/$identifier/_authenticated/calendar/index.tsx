import { createFileRoute } from '@tanstack/react-router'
import CalendarPage from '@/features/calendar'

import { withAuth } from '@/components/withAuthAccess';

const Protected = withAuth(CalendarPage,'settings.calendar_master.view');

export const Route = createFileRoute('/$identifier/_authenticated/calendar/')({
  component: Protected,
})
