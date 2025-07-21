import axios from 'axios'
import { Contact } from '@/types/contact'

const API_URL = 'http://localhost/crm/backend/public/api/v1'

export const getContacts = async (): Promise<Contact[]> => {
  const { data } = await axios.get<{ data: Contact[] }>(`${API_URL}/contacts`)
  return data.data
}

export const createContact = async (formData: FormData): Promise<Contact> => {
  const { data } = await axios.post<{ data: Contact }>(`${API_URL}/contacts`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data.data
}
