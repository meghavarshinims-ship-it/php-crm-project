import { createFileRoute } from '@tanstack/react-router'
import AppointmentSuccess from '@/features/calendar/appointment/success'

export const Route = createFileRoute(
  '/$identifier/widget/booking/$calendarName/success/'
)({
  component: AppointmentSuccess,
  validateSearch: (search) => ({
    appointment_id: search.appointment_id as string | undefined,
  }),
})
