import axios from 'axios'
import { format } from 'date-fns'

export const listRawAppointments = async (params: any, lang?: string) => {
  const { data = [] } = await axios.get(`/calendar-appointment`, {
    params: { ...params, lang },
  })

  const transformData = () => {
    return data.data?.map((el: any) => ({
      id: el.id,
      title: el.appointment_title,
      date: new Date(el.start_time),
      start_time: format(new Date(el.start_time), 'HH:mm'),
      end_time: format(new Date(el.end_time), 'HH:mm'),
      color: el.calendar.meeting_colour ?? '#3E8E41',
      meta: el,
    }))
  }

  return transformData() || []
}
