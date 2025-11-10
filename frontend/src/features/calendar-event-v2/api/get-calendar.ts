import axios, { AxiosResponse } from 'axios'
import { ICalendar } from '../../../features/calendar/types'

export const getCalendar = async (id: string) => {
  const { data: response } = await axios.get<AxiosResponse<ICalendar>>(
    `/calendars/${id}`
  )

  return response.data
}

export const getAllCalendarsList = async () => {
  const { data } = await axios.get<ICalendar[]>('/calendars')
  console.log(data);
  
  return data
}