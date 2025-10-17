import axios from 'axios'

export const listTimezones = async (params: any): Promise<any[]> => {
  const { data } = await axios.get<{ data: any[] }>(`/timezones`, {
    params,
  })
  return data.data
}
