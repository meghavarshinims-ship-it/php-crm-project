import axios from 'axios'
import { Contact } from '@/types/contact'

// const API_URL = 'http://localhost/crm/backend/public/api/v1' //For development
// const API_URL = 'https://api.archesconstructioncrm.com/api/v1' //For production
const API_URL = import.meta.env.VITE_API_BASE_URL + '/v1'

// export const getContacts = async (): Promise<Contact[]> => {
//   const { data } = await axios.get<{ data: Contact[] }>(`${API_URL}/contacts`)
//   return data.data
// }
export const getContacts = async (params?: Record<string, string> | URLSearchParams): Promise<Contact[]> => {
  const { data } = await axios.get<{ data: Contact[] }>(`${API_URL}/contacts`, {
    headers: {
      'Content-Type': 'application/json',
    },
    params,
  })
  return data.data
}

export const getContactsMetaData = async () => {
  const { data } = await axios.get<{meta: any, links: any}>(`${API_URL}/contacts`)
  return {
    'meta': data.meta,
    'links': data.links
  }
}

export const getContactsBId = async () => {
  const { data } = await axios.get(`${API_URL}/contacts/2`);
  return data.data;
}
export const updateContactsBId = async (payload: any) => {
  const { data } = await axios.put(`${API_URL}/contacts/2`, payload, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return data.data;
};
export const getHomeRequirements = async () => {
  const { data } = await axios.get(`${API_URL}/home-requirements`);
  return data.data;
}

export const getContactsByPage = async (page: number): Promise<Contact[]> => {
  const { data } = await axios.get<{ data: Contact[] }>(`${API_URL}/contacts?page=${page}`)
  return data.data
}

export const createContact = async (formData: FormData): Promise<Contact> => {
  const { data } = await axios.post<{ data: Contact }>(`${API_URL}/contacts`, formData)
  return data.data
}
// export const createContact = async (formData: FormData): Promise<Contact> => {
//   // const { data } = await axios.post<{ data: Contact }>(`${API_URL}/contacts`, formData)
//   const resData = await fetch(`${API_URL}/contacts`, {method: 'POST', body: formData, cache: 'no-store',
//   })
//   const data = await resData.json()
//   return data
// }

export const getCountries = async () => {
  const { data } = await axios.get(`${API_URL}/countries`)
  return data.data
}

export const getStatesByCountry = async (countryId: number) => {
  const { data } = await axios.get(`${API_URL}/states/${countryId}`)
  return data.data
}

export const getCitiesByState = async (stateId: number) => {
  const { data } = await axios.get(`${API_URL}/cities/${stateId}`)
  return data.data
}

export const getPriceRanges = async () => {
  const { data } = await axios.get(`${API_URL}/price-ranges`)
  return data.data
}

export const getCommunities = async () => {
  const { data } = await axios.get(`${API_URL}/communities`)
  return data.data
}

export const getRegions = async () => {
  const { data } = await axios.get(`${API_URL}/regions`)
  return data.data
}

export const getTags = async () => {
  const { data } = await axios.get(`${API_URL}/tags`)
  return data.data
}

export const getHomeDesigns = async () => {
  const { data } = await axios.get(`${API_URL}/home-designs`)
  return data.data
}

export const getRealtors = async () => {
  const { data } = await axios.get(`${API_URL}/realtors`)
  return data.data
}

export const getRelationships = async () => {
  const { data } = await axios.get(`${API_URL}/relationships`)
  return data.data
}

export const changeStatus = async (body: { status: string, ids: number[] }) => {
  const { data } = await axios.post(`${API_URL}/contacts-status`, body)
  return data.data
}

export const getPriorities = async () => {
  const { data } = await axios.get(`${API_URL}/priorities`)
  return data.data
}

export const createTag = async (name: string) => {
  const { data } = await axios.post(`${API_URL}/tags`, { name })
  return data.data
}

export const updateContact = async (id: number, body: any) => {
  const { data } = await axios.put(`${API_URL}/contacts/${id}`, body)
  return data.data
}

export const updateContactTags = async (body: any, url: string = 'contacts-tags') => {
  const { data } = await axios.post(`${API_URL}/${url}`, body);
  return data.data;
}

export const deleteContacts = async (body: { ids: number[] }) => {
  const { data } = await axios.post(`${API_URL}/delete-contacts`, body);
  return data.data;
}

export const downloadContacts = async (body: any, config?: any) => {
  const { data } = await axios.post(`${API_URL}/export-contacts`, body, config)
  return data
}

export const uploadContacts = async (formData: FormData) => {
  const { data } = await axios.post(`${API_URL}/import-contacts`, formData)
  return data
}
