import axios from 'axios'
import { format, isValid } from 'date-fns'

type Params = {
  calendar_id?: string
  team_member?: string
}

export const listAppointments = async (params: Params, lang?: string) => {
  const { data = [] } = await axios.get(`/calendar-appointment`, {
    params: { ...params, lang },
  })

  console.log('Fetched appointments:', data.data)

  return transformData(data.data)
}

export const listRawAppointments = async (params: Params) => {
  const { data = [] } = await axios.get(`/calendar-appointment`, {
    params,
  })

  return data.data
}

function transformData(data: any[]) {
  const result: Record<string, any[]> = {}

  data.forEach((item) => {
    const date = new Date(item.start_time)
    // Use full date string (YYYY-MM-DD) as key to avoid month issues
    const dayKey = format(date, 'yyyy-MM-dd')

    const start = isValid(date) ? format(date, 'hh-mm a') : ''
    const end = isValid(new Date(item.end_time))
      ? format(new Date(item.end_time), 'hh-mm a')
      : ''

    console.log('Processing appointment:', dayKey, date, item.start_time)
    const entry = {
      id: item.id.toString(),
      title: item.calendar?.name || item.additional_info || 'Untitled',
      time: `${start} to ${end}`,
      attendees: [
        `${item.first_name} ${item.last_name}`.trim(),
        `${item.team_member?.first_name} ${item.team_member?.last_name}`.trim(),
      ],
      type: 'meeting',
      color: 'blue',
      meta: item,
    }

    if (!result[dayKey]) {
      result[dayKey] = []
    }
    result[dayKey].push(entry)
  })

  return result
}
