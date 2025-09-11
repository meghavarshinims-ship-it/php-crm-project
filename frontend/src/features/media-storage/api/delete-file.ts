import axios from 'axios'

export const deleteFile = async (id: string) => {
  const { data } = await axios.delete(`/drive-delete/${id}`)
  return data
}
