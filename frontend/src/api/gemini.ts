import axios from 'axios'

export const getGeminiProvider = async (provider: any) => {
  const { data } = await axios.get(`/grammar-provider?provider=${provider}`)
  return data.data
}

export const createGeminiProvider = async (body: { provider: string | undefined, key: string | undefined, value: string | undefined }) => {
  const { data } = await axios.post(`/grammar-provider`, body)
  return data.data
}

export const fixGemini = async (body: { text: string }) => {
  const { data } = await axios.post(`/fix-grammar`, body)
  return data.data
}

export const deleteGeminiProvider = async (body: { provider: string | undefined }) => {
  const { data } = await axios.delete(`/grammar-provider`, { data: body })
  return data.data
}
