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

export const listTimezonesPaginated = async (
  params: any,
  lang: string
): Promise<{ data: any[]; meta: any; links: any[] }> => {
  const { data } = await axios.get<{ data: any[]; meta: any; links: any[] }>(`/timezones`, {
    params: {
      ...params,
      lang,
    },
  })

  return data
}
