import axios from 'axios'
import { HomeDesign } from '@/types/homedesign'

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
  formData.append('_method', 'PUT')

  const { data } = await axios.post(`/home-designs/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })

  return data // 👈 return response for caller
}

export const deleteHomeDesign = async (id: number) => {
  const { data } = await axios.delete(`/home-designs/${id}`)
  return data
}

// Get paginated home designs with optional filters
export const getHomeDesignByPage = async (
  page: number,
  filters?: Record<string, any>
): Promise<HomeDesign[]> => {
  const params = { page, ...filters }
  const { data } = await axios.get<{ data: HomeDesign[] }>('/home-designs', {
    params,
  })
  return data.data
}

// Get metadata with optional filters
export const getHomeDesignMetaData = async (filters?: Record<string, any>) => {
  const { data } = await axios.get<{ meta: any; links: any }>('/home-designs', {
    params: filters || {},
  })
  return {
    meta: data.meta,
    links: data.links,
  }
}
