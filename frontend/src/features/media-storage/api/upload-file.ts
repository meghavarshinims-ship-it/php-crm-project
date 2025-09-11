import axios from 'axios'

export const uploadFile = async (payload: FormData) => {
  const { data } = await axios.post('/drive-upload', payload)
  return data
}
