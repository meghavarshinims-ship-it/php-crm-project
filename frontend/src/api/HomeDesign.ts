import axios from 'axios'

export const createHomeDesign = async (formData: FormData) => {
  const { data } = await axios.post(`/home-designs`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return data
}

export const getHomeDesignList = async (params?: any) => {
  const { data } = await axios.get(`/home-designs`, { params })
  return data
}

export const getHomeDesignById = async (id: number) => {
  const { data } = await axios.get(`/home-designs/${id}`)
  return data
}

export const updateHomeDesign = async (id: number, formData: FormData) => {
  // Add _method=PUT to FormData
  formData.append('_method', 'PUT')

  // Debug: Check FormData
  for (let [key, value] of formData.entries()) {
    console.log('FormData:', key, value)
  }

  const { data } = await axios.post(`/home-designs/${id}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
}
export const deleteHomeDesign = async (id: number) => {
  const { data } = await axios.delete(`/home-designs/${id}`)
  return data
}
