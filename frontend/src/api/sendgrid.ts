import axios from "axios"

export const getSendGridDetails = async () => {
  const { data } = await axios.get(`/sendgrid/integration`)
  return data.data
}

export const createSendGridDetails = async (body: any) => {
  const { data } = await axios.post(`/sendgrid/integration`, body)
  return data
}

export const deleteSendGridDetails = async () => {
  const { data } = await axios.delete(`/sendgrid/integration`)
  return data
}
