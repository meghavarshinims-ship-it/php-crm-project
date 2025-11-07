import axios from 'axios'

export const getTimeZones = async (
) => {
  const response = await axios.get(
    `/timezones`
  )
  console.log('timezones',response);
  
  return response.data?.data
}