import axios from 'axios'

export const downloadFile = async (id: string) => {
  const { data } = await axios.get(`/drive-download/${id}`, {
    responseType: 'blob',
  })

  return data
}
