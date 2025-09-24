import axios from 'axios'

export const createHomeDesign = async (formData: FormData) => {
  const { data } = await axios.post(`/home-designs`, formData)
  return data.data
}
