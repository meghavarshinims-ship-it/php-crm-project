import axios from 'axios'

export const duplicateCalendar = async (id: string) => {
  const { data } = await axios.post(`/calendars/${id}/duplicate`)
  return data
}
