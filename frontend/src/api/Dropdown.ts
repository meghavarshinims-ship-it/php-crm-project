import axios from 'axios'

export const getStatus = async () => {
  const { data } = await axios.get(`/get-status`)
  return data.data
}
export const getLotStatus = async () => {
  const { data } = await axios.get(`/lot-statuses-active`)
  return data.data
}

export const getHomeDesignStatus = async () => {
  const { data } = await axios.get(`/get-home-designs-status`)
  return data.data
}

export const getModelStatus = async () => {
  const { data } = await axios.get(`/dropdown/model-status-options`)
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

export const getHomeDesignSeries = async () => {
  const { data } = await axios.get(`/home-design-series?limit=all`)
  return data.data
}


export const getHomeDesigns = async () => {
  const { data } = await axios.get(`/dropdown/designs`)
  return data.data
}

export const getSalesRep = async () => {
  const { data } = await axios.get(`/dropdown/sales-reps`)
  return data.data
}

export const getStories = async () => {
  const { data } = await axios.get(`/dropdown/stories-options`)
  return data.data
}

export const getHomedesignImagesCategory = async () => {
  const { data } = await axios.get(`/dropdown/gellary_categories/home_design`)
  return data.data
}
