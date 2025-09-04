import axios from 'axios'
import { Contact } from '@/types/contact'

// const API_URL = 'http://localhost/crm/backend/public/api/v1' //For development
// const API_URL = 'https://api.archesconstructioncrm.com/api/v1' //For production
const API_URL = import.meta.env.VITE_API_BASE_URL + '/v1'

// Add Contact page 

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
  const { data } = await axios.get<{ meta: any, links: any }>(`${API_URL}/contacts`)
  return {
    'meta': data.meta,
    'links': data.links
  }
}

export const getContactById = async (id: number) => {
  const { data } = await axios.get(`${API_URL}/contacts/${id}`);
  return data.data;
}

export const updateContactsBId = async (payload: any, id: number) => {
  const { data } = await axios.put(`${API_URL}/contacts/${id}`, payload, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return data.data;
}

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

// Contact Table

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

// Contact Details

// -- Appointment
export const addAppointment = async (body: any) => {
  const { data } = await axios.post(`${API_URL}/appointments`, body)
  return data.data
}

export const getAppointments = async (id: number) => {
  const { data } = await axios.get(`${API_URL}/appointments?contact_id=${id}`)
  return data.data
}

export const getRecentActivities = async (id: number) => {
  const { data } = await axios.get(`${API_URL}/activities/${id}`)
  return data.data
}

// -- Email
export const sendMail = async (formData: any) => {
  const { data } = await axios.post(`${API_URL}/email-logs`, formData)
  return data.data
}

export const getMailLogs = async (id: number) => {
  const { data } = await axios.get(`${API_URL}/email-logs?contact_id=${id}`)
  return data.data
}

export const deleteMailLog = async (id: number) => {
  const { data } = await axios.delete(`${API_URL}/email-logs/${id}`)
  return data.data
}

// -- Message
export const getMessagesLogs = async (id: number, type: string) => {
  const { data } = await axios.get(`${API_URL}/message-logs/${id}?type=${type}`)
  return data.data
}

export const sendMessage = async (body: any) => {
  const { data } = await axios.post(`${API_URL}/message-log`, body)
  return data.data
}

// -- Notes
export const addNotes = async (body: any) => {
  const { data } = await axios.post(`${API_URL}/notes`, body)
  return data.data
}

export const getNotes = async (id: number, id_type: string) => {
  const { data } = await axios.get(`${API_URL}/notes?${id_type}=${id}`)
  return data.data
}

export const deleteNote = async (id: number) => {
  const { data } = await axios.delete(`${API_URL}/notes/${id}`)
  return data.data
}

// -- Task
export const addTask = async (body: any) => {
  const { data } = await axios.post(`${API_URL}/tasks`, body)
  return data.data
}

export const getTasks = async (id: number, id_type: string) => {
  const { data } = await axios.get(`${API_URL}/tasks?${id_type}=${id}`)
  return data.data
}

export const deleteTask = async (id: number) => {
  const { data } = await axios.delete(`${API_URL}/tasks/${id}`)
  return data.data
}

// -- Document
export const addDocument = async (body: any, id: number) => {
  const { data } = await axios.post(`${API_URL}/contact-documents/${id}`, body)
  return data.data
}

export const deleteDocument = async (id: number, body: any) => {
  const { data } = await axios.delete(`${API_URL}/contact-documents/${id}`, {
    data: body,
  });
  return data.data;
};

// -- Calls
export const getCallLogs = async (body: any) => {
  const { data } = await axios.get(`${API_URL}/calls`, body)
  return data.data
}

export const makeCall = async (body: any) => {
  const { data } = await axios.post(`${API_URL}/calls/make`, body)
  return data.data
}

export const deleteCallLog = async (id: number) => {
  const { data } = await axios.delete(`${API_URL}/calls/${id}`)
  return data.data
}