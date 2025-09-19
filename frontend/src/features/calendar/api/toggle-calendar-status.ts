import axios from 'axios'

export const toggleCalendarStatus = async (id: string) => {
  const { data } = await axios.post(`/calendars/${id}/toggle-status`)
  return data
}
