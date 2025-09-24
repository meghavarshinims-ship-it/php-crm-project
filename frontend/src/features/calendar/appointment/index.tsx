import { AppointmentBooking } from './appointment-booking'
import { AppointmentProvider } from './appointment-provider'

export default function Appointment() {
  return (
    <AppointmentProvider>
      <AppointmentBooking />
    </AppointmentProvider>
  )
}
