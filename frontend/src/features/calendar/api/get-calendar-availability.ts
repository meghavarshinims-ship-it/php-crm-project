import axios from 'axios'

export const getAppointmentAvailability = async (
  calendarId?: string,
  date?: string
) => {
  const response = await axios.get(
    `/calendars/${calendarId}/appointment-availability`,
    {
      params: { date },
    }
  )
  return response.data?.data
}
