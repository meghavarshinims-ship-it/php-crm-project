import axios, { AxiosResponse } from 'axios'
import { ICalendar } from '../../../features/calendar/types'

export const getCalendar = async (id: string) => {
  const { data: response } = await axios.get<AxiosResponse<ICalendar>>(
    `/calendars/${id}`
  )

  return response.data
}

export const getAllCalendarsList = async (lang?: string, sort_by: string = "asc") => {
  const { data } = await axios.get<ICalendar[]>('/calendars', { 
    params: { 
      lang,
      sort_by 
    } 
  })

  return data
}