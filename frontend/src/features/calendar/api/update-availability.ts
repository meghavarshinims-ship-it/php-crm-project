import axios from 'axios'

export const updateAvailability = async (id: string, data: any) => {
  const { data: responseData } = await axios.put(
    `/calendars/${id}/availability`,
    data
  )

  return responseData
}
