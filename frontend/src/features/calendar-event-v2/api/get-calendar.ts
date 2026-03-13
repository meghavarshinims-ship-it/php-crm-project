import axios, { AxiosResponse } from 'axios'
import { ICalendar } from '../../../features/calendar/types'

export const getCalendar = async (id: string) => {
  const { data: response } = await axios.get<AxiosResponse<ICalendar>>(
    `/calendars/${id}`
  )

  return response.data
}

export const getAllCalendarsList = async (lang?: string, sort_by: string = "asc", page: number = 1, per_page: number = 10, search?: string): Promise<any> => {
  const { data } = await axios.get('/calendars/dropdown', { 
    params: { 
      lang,
      sort_by,
      page,
      per_page,
      name: search,
      is_active: 1
    } 
  })

  return data
}