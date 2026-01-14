import axios, { AxiosResponse } from 'axios'
import { ICalendar } from '../../../features/calendar/types'

export const getCalendar = async (id: string) => {
  const { data: response } = await axios.get<AxiosResponse<ICalendar>>(
    `/calendars/${id}`
  )

  return response.data
}

export const getAllCalendarsList = async (lang?: string, sort_by: string = "asc"): Promise<ICalendar[]> => {
  const { data } = await axios.get('/calendars/dropdown', { 
    params: { 
      lang,
      sort_by 
    } 
  })

  return Array.isArray(data) ? data : data.data || []
}