import axios from 'axios'
import { ICalendar } from '../types'

export const updateCalendar = async (
  calendarId: string,
  updatedData: Partial<ICalendar>
) => {
  const response = await axios.put(`/calendars/${calendarId}`, updatedData)

  return response.data.data as ICalendar
}
