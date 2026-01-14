import axios from 'axios'
import { format, isValid } from 'date-fns'

export const listRawAppointments = async (params: any, lang?: string) => {
  const { data = [] } = await axios.get(`/calendar-appointment`, {
    params: { ...params, lang },
  })

  const transformData = () => {
    return data.data?.map((el: any) => {
      // API returns localized date strings (e.g. "jan 10... suis") which JS new Date() cannot parse.
      // We must manually normalize these to English/ISO format for the Calendar to work.
      const monthMap: Record<string, string> = { janv: 'Jan', jan: 'Jan', févr: 'Feb', fév: 'Feb', mars: 'Mar', mar: 'Mar', avr: 'Apr', mai: 'May', juin: 'Jun', juil: 'Jul', août: 'Aug', sept: 'Sep', sep: 'Sep', oct: 'Oct', nov: 'Nov', déc: 'Dec' }

      let dateStr = el.start_time.toLowerCase().replace(/\bsuis\b|\bpt\b/g, '').trim()
      Object.keys(monthMap).forEach(k => dateStr = dateStr.replace(k, monthMap[k]))
      
      let date = new Date(dateStr)
      if (!isValid(date)) date = new Date(el.start_time)

      let endDateStr = el.end_time.toLowerCase().replace(/\bsuis\b|\bpt\b/g, '').trim()
      Object.keys(monthMap).forEach(k => endDateStr = endDateStr.replace(k, monthMap[k]))
      
      let endDate = new Date(endDateStr)
      if (!isValid(endDate)) endDate = new Date(el.end_time)

      const isValidDate = isValid(date)
      const isValidEndDate = isValid(endDate)

      return {
        id: el.id,
        title: el.appointment_title,
        date: isValidDate ? date : new Date(), // Fallback to now or handle error
        start_time: isValidDate ? format(date, 'HH:mm') : '00:00',
        end_time: isValidEndDate ? format(endDate, 'HH:mm') : '00:00',
        color: el.calendar.meeting_colour ?? '#3E8E41',
        meta: el,
      }
    })
  }

  return transformData() || []
}
