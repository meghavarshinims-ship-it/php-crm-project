import axios from 'axios'
import { ICalendar } from '../types'

export const createCalendar = async (payload: Partial<ICalendar>) => {
  const { data } = await axios.post(`/calendars`, payload)

  return data
}
