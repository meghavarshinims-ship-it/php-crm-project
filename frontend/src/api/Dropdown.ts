import axios from 'axios'

export const getStatus = async () => {
  const { data } = await axios.get(`/get-status`)
  return data.data
}
export const getPropertyCategory = async () => {
  const { data } = await axios.get(`/get-property-category`)
  return data.data
}
export const getCommunities = async () => {
  const { data } = await axios.get(`/get-communities`)
  return data.data
}
export const getHomeDesignStories = async () => {
  const { data } = await axios.get(`/get-home-designs-stories`)
  return data.data
}
