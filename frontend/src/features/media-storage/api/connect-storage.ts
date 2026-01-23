import axios from 'axios'

interface ConnectResponse {
  url: string
}
export const connectStorage = async () => {
  const { data } = await axios.get<ConnectResponse>(`/google-connect`)
  return data
}

export const connectDropbox = async () => {
  const { data } = await axios.get<ConnectResponse>(`/dropbox/auth-url`)
  return data
}

export const connectFilesentry = async () => {
  const { data } = await axios.post(`/filesentry-login`)

  return data
}
