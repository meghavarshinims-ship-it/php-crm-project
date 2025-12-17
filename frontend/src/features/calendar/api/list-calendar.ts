import axios from 'axios'
import { CalendarResponse } from '../types'

type Params = {
  page: number
  limit: number
  status?: string
  type?: string
  team_member?: string
  custom_url?: string
  lang?: string
}

export const listCalendar = async ({
  page = 1,
  limit = 10,
  ...rest
}: Params) => {
  const { data } = await axios.get<CalendarResponse>(`/calendars/details`, {
    params: {
      page,
      limit,
      ...rest,
    },
  })
  console.log('ShareableCalendarResponse', data)
  return data
}
