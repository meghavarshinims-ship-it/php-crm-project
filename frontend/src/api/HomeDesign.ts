import axios from 'axios'
import { FileManagementResponse } from '@/types/filemanagement'
import { HomeDesign } from '@/types/homedesign'

export const createHomeDesign = async (formData: FormData) => {
  const { data } = await axios.post(`/home-designs`, formData, {
    headers: {
      Accept: 'application/json',
    },
  })
  return data
}

export const createEmployee = async (employeeData: any) => {
  const { data } = await axios.post(`/employees`, employeeData)
  return data.data
}
export const getHomeDesignList = async (params?: any, lang?: string) => {
  const { data } = await axios.get(`/home-designs`, {
    params: {
      ...params,
      lang,
    },
  })
  return data
}

export const getHomeDesignById = async (id: number) => {
  const { data } = await axios.get(`/home-designs/${id}`)
  return data
}

export const updateHomeDesign = async (id: number, formData: FormData) => {
  formData.append('_method', 'PUT')

  const { data } = await axios.post(`/home-designs/${id}`, formData, {
    headers: {
      Accept: 'application/json',
    },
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
export const uploadHomeDesignFiles = async (
  homeDesignId: number,
  formData: FormData
) => {
  const { data } = await axios.post(
    `/home-design-file-management/${homeDesignId}/files`,
    formData,
    {
      headers: {
        Accept: 'application/json',
      },
    }
  )
  return data
}

export const getFileManagementList = async (
  homeDesignId: number,
  params?: any
) => {
  const { data } = await axios.get<FileManagementResponse>(
    `/home-design-file-management/${homeDesignId}/files`,
    { params }
  )
  return data
}

export const deleteFileManagement = async (
  homeDesignId: number,
  fileId: number
) => {
  const { data } = await axios.delete(
    `/home-design-file-management/${homeDesignId}/files/${fileId}`
  )
  return data
}

export const updateFileSortOrder = async (
  homeDesignId: number,
  fileId: number,
  sortOrder: number
) => {
  const { data } = await axios.put(
    `/home-design-file-management/${homeDesignId}/files/${fileId}`,
    { sort_order: sortOrder }
  )
  return data
}

export const updateFileStatus = async (
  homeDesignId: number,
  fileId: number,
  isOnline: boolean
) => {
  const { data } = await axios.put(
    `/home-design-file-management/${homeDesignId}/files/${fileId}`,
    { is_online: isOnline ? '1' : '0' }
  )
  return data
}
// api/HomeDesign.ts
// api/HomeDesign.ts
// api/HomeDesign.ts
export const updateFileManagement = async (
  homeDesignId: number,
  fileId: number,
  formData: FormData
) => {
  // For update, we should use POST with _method=PUT for Laravel
  formData.append('_method', 'PUT')

  const response = await axios.post(
    `/home-design-file-management/${homeDesignId}/files/${fileId}`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}
export interface ExportHomeDesignsParams {
  type: 'PDF' | 'CSV'
  search: string
  stories: string[]
  series: string[]
  status_get: string
  beds: string[]
  baths: string[]
  squareFeet: string[]
  page?: number
}

export const exportHomeDesigns = async (params: ExportHomeDesignsParams) => {

  const paramsToSend = {
  name: params.search || undefined,
  home_design_story_id: params.stories.join(',') || undefined,
  series: params.series.join(',') || undefined,
  status_id: params.status_get || undefined,
  beds: params.beds.join(',') || undefined,
  baths: params.baths.join(',') || undefined,
  square_feet: params.squareFeet.join(',') || undefined,
  page: params.page || 1,
  type: params.type,
}

  const response = await axios.get(`home-design/export-data`, {
    // Changed endpoint
    params:paramsToSend,
    responseType: 'blob',
  })
  return response
}
