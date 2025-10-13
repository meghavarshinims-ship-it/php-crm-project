import axios from 'axios'

export interface Appointment {
  first_name: string
  last_name: string
  calendar_id: number
  email: string
  phone: string
  start_time: string // ISO string or "YYYY-MM-DD HH:mm"
  end_time: string // ISO string or "YYYY-MM-DD HH:mm"
  additional_info?: string // optional, if sometimes not provided
  appointment_source?: string
}

export const updateAppointment = async (payload: Appointment) => {
  const { data } = await axios.post(`/calendar-appointment/book`, payload)

  return data
}
