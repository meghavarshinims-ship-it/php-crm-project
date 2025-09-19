import axios from 'axios'

export const archiveCalendar = async (id: string) => {
  const { data } = await axios.post(`/calendars/${id}/archive`)
  return data
}
