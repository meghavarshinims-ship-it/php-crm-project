import axios from 'axios'

type Params = {
  calendar_id?: string
  team_member?: string
}

export const listAppointments = async (params: Params) => {
  const { data = [] } = await axios.get(`/calendar-appointment`, {
    params,
  })

  console.log('Fetched appointments:', data.data)

  return transformData(data.data)
}

function transformData(data: any[]) {
  const result: Record<string, any[]> = {}

  data.forEach((item) => {
    const date = new Date(item.start_time)
    // Use full date string (YYYY-MM-DD) as key to avoid month issues
    const dayKey = date.toISOString().slice(0, 10) // '2024-06-29'

    const start = date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
    const end = new Date(item.end_time).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })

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
