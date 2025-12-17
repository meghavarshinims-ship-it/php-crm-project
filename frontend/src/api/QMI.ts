// api/qmi.ts
import axios from 'axios'
import { QmiFilters, QmiResponse } from '@/types/qmi'

export interface EmailData {
  to_email: string
  subject: string
  message: string
  qmi_lot_id?: number
  qmi_lot_ids?: number[]
  is_qmi_list?: boolean
  filters?: any
}

export const getQmiLots = async (
  filters: QmiFilters = {},
  lang?: string
): Promise<QmiResponse> => {
  const params = new URLSearchParams()

  if (filters.page) params.append('page', filters.page.toString())
  if (filters.search) params.append('search', filters.search)
  if (filters.community) params.append('community', filters.community)
  if (filters.status) params.append('lot_status', filters.status)
  if (filters.home_design) params.append('home_design', filters.home_design)
  if (filters.per_page) params.append('per_page', filters.per_page.toString())
  if (lang) params.append('lang', lang)
  const queryString = params.toString()
  const url = `qmi-lots${queryString ? `?${queryString}` : ''}`

  const { data } = await axios.get(url)
  return data
}

export const downloadQmiPdf = async (lotId: number): Promise<Blob> => {
  const { data } = await axios.get(`qmi-lots/${lotId}/pdf`, {
    responseType: 'blob',
    headers: {
      Accept: 'application/pdf',
    },
  })
  return data
}

export const downloadQmiListPdf = async (filters: any) => {
  const response = await axios.get(`qmi-lots/download-list-pdf`, {
    params: filters,
    responseType: 'blob',
    headers: {
      Accept: 'application/pdf',
    },
  })
  return response
}

export const sendQmiEmail = async (
  emailData: EmailData
): Promise<{ success: boolean; message: string }> => {
  const { data } = await axios.post('send-qmi-email', emailData, {
    headers: {
      'Content-Type': 'application/json',
    },
  })
  return data
}
