import { createFileRoute } from '@tanstack/react-router'
import ManageCalendar from '@/features/calendar/manage-calendar'

export const Route = createFileRoute(
  '/$identifier/_authenticated/calendar/$id/'
)({
  component: ManageCalendar,
})
