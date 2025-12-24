import axios from 'axios'

export const listTimezones = async (
  params: any,
  lang: string
): Promise<any[]> => {
  const { data } = await axios.get<{ data: any[] }>(`/timezones`, {
    params: {
      ...params,
      lang,
    },
  })

  return data.data
}
