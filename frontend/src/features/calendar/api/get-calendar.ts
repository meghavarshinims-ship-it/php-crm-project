import axios, { AxiosResponse } from 'axios'
import { ICalendar } from '../types'

export const getCalendar = async (id: string) => {
  const { data: response } = await axios.get<AxiosResponse<ICalendar>>(
    `/calendars/${id}`
  )

  return response.data
}

export const getAllCalendarsList = async (lang?: string) => {
  const { data } = await axios.get<ICalendar[]>('/calendars', { params: { lang } })

  return data
}