import { createFileRoute } from '@tanstack/react-router'
import Appointment from '@/features/calendar/appointment'

export const Route = createFileRoute(
  '/$identifier/widget/booking/$calendarName/'
)({
  component: Appointment,
})
