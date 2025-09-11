import axios from 'axios'

export async function renameFile(id: string, payload: { name: string }) {
  const { data } = await axios.put(`/google-drive/rename/${id}`, payload)
  return data
}
