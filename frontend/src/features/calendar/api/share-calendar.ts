import axios from 'axios'

interface ShareCalendarResponse {
  status: string
  message: string
  data: {
    scheduling_link: string
    permanent_link: string
  }
}

export const shareCalendar = async (id?: string) => {
  const { data } = await axios.get<ShareCalendarResponse>(
    `/calendars/${id}/share-calendar`
  )

  return data
}
