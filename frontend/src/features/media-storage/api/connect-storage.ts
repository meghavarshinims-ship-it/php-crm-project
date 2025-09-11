import axios from 'axios'

interface ConnectResponse {
  url: string
}
export const connectStorage = async () => {
  const { data } = await axios.get<ConnectResponse>(`/google-connect`)
  return data
}
