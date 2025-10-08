import axios from 'axios'

export const deleteAppointment = async (id: string) => {
  const { data } = await axios.delete(`/calendar-appointment/${id}`)
  return data
}
