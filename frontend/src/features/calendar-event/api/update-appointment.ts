import axios from 'axios'

export const updateAppointment = async (id: string, payload: any) => {
  const { data } = await axios.put(`/calendar-appointment/${id}`, payload)
  return data
}
