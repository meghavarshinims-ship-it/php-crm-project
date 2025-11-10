import axios from 'axios'

export const getAppointmentAvailability = async (
  calendarId?: string,
  date?: string,
  timezone?: string
) => {
  const response = await axios.get(
    `/calendars/${calendarId}/appointment-availability`,
    {
      params: { date, timezone },
    }
  )
  console.log('avalibility',response);
  
  return response.data?.data
}
