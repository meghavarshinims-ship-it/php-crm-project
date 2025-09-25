import axios from 'axios'

type Params = {
  calendar_id?: string
  team_member?: string
}

export const listAppointments = async (params: Params) => {
  const { data } = await axios.get(`/calendar-appointment`, {
    params,
  })

  return data
}
