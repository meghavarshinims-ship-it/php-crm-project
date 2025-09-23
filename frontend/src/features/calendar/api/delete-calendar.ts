import axios from 'axios'

export const deleteCalendar = async (id: string) => {
  const { data } = await axios.delete(`/calendars/${id}`)
  return data
}
