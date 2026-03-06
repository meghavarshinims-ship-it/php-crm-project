import axios from 'axios'
import { Contact, ContactList } from '@/types/contact'

// const API_URL = 'http://localhost/crm/backend/public/api/v1' //For development
// const API_URL = 'https://api.archesconstructioncrm.com/api/v1' //For production
// const API_URL = import.meta.env.VITE_API_BASE_URL + '/v1'

// Add Contact page

export interface ContactsApiResponse {
  data: ContactList[];
  meta: {
    per_page: number;
    next_cursor: string | null;
    prev_cursor: string | null;
    total_contacts?: number;
    total?: number;
    current_page?: number;
    last_page?: number;
  };
}

export const getContacts = async (
  params?: Record<string, string> | URLSearchParams
): Promise<ContactsApiResponse> => {
  const { data } = await axios.get<ContactsApiResponse>(`/contacts_list`, {
    headers: {
      'Content-Type': 'application/json',
    },
    params,
  });

  return data;
};

export const getContactsForAppointment = async (
  params?: Record<string, string> | URLSearchParams, lang?: string
): Promise<{ id: number; first_name: string; last_name: string }[]> => {
  const { data } = await axios.get<{
    data: { id: number; first_name: string; last_name: string }[]
  }>(`/contacts`, {
    headers: {
      'Content-Type': 'application/json',
    },
    params: { ...params, lang, sort_by: 'asc' }
   
  })
  return data.data
}


export const getContactById = async (id: number, lang?: string) => {
  const { data } = await axios.get(`/contacts/${id}`, { params: { lang } })
  return data.data
}

export const getContactEditById = async (id: number, lang?: string) => {
  const { data } = await axios.get(`/edit_contact_details/${id}`, { params: { lang } })
  return data.data
}

export const updateContactsBId = async (payload: any, id: number) => {
  const { data } = await axios.put(`/contacts/${id}`, payload, {
    headers: {
      'Content-Type': 'application/json',
    },
  })
  return data.data
}

export const getHomeRequirements = async (lang?: string) => {
  const { data } = await axios.get(`/home-requirements`, { params: { lang } })
  return data.data
}

export const getContactsByPage = async (
  page: number,
  params?: any
): Promise<any[]> => {
  const queryParams = new URLSearchParams();
  queryParams.append('page', page.toString());

  // Add any additional params
  if (params) {
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && key !== 'page') {
        queryParams.append(key, params[key]);
      }
    });
  }

  const { data } = await axios.get(`/contacts?${queryParams.toString()}`);
  return data.data;
};

export const getContactsMetaData = async (params?: any) => {
  const queryParams = new URLSearchParams(params || {});
  const url = `/contacts_list?${queryParams.toString()}`;

  const { data } = await axios.get(url);
  return {
    meta: data.meta,
    links: data.links
  };
};

export const createContact = async (formData: FormData): Promise<Contact> => {
  const { data } = await axios.post<{ data: Contact }>(`/contacts`, formData)
  return data.data
}

export const getCountries = async (lang?: string) => {
  const { data } = await axios.get(`/countries`, { params: { lang } })
  return data.data
}

export const getAllocatedPhones = async (term = '') => {
  const url = term
    ? `/get-all-phone-number?term=${encodeURIComponent(term)}`
    : `/get-all-phone-number`

  const { data } = await axios.get(url)
  return data.data
}


export const getStatesByCountry = async (countryId: number, lang?: string) => {
  const { data } = await axios.get(`/states/${countryId}`, { params: { lang } })
  return data.data
}

export const getCitiesByState = async (stateId: number, lang?: string) => {
  const { data } = await axios.get(`/cities/${stateId}`, { params: { lang } })
  return data.data
}

export const getPriceRanges = async () => {
  const { data } = await axios.get(`/price-ranges`)
  return data.data
}

export const getCommunities = async (lang: string) => {
  const { data } = await axios.get(`/communities`, { params: { lang } })
  return data.data
}

export const getRegions = async () => {
  const { data } = await axios.get(`/regions`)
  return data.data
}

export const getTags = async (params?: any, lang?: string, sort_by?: string) => {
  const { data } = await axios.get(`/tags`, { params: { ...params, lang, sort_by } })
  return data.data
}

export const getTagById = async (id: number, lang?: string) => {
  const { data } = await axios.get(`/tags/${id}`, { params: { lang } })
  return data.data
}

export const getHomeDesigns = async () => {
  const { data } = await axios.get(`/home-designs`)
  return data.data
}

export const getRealtors = async () => {
  const { data } = await axios.get(`/realtors`)
  return data.data
}

export const getRelationships = async (lang?: string) => {
  const { data } = await axios.get(`/relationships`, { params: { lang } })
  return data.data
}

// Contact Table

export const changeStatus = async (body: { status: string; ids: number[] }) => {
  const { data } = await axios.post(`/contacts-status`, body)
  return data.data
}

export const getPriorities = async () => {
  const { data } = await axios.get(`/priorities`)
  return data.data
}

export const createTag = async (name: string) => {
  const { data } = await axios.post(`/tags`, { name })
  return data.data
}

export const updateContact = async (id: number, body: any) => {
  const { data } = await axios.put(`/contacts/${id}`, body)
  return data.data
}

export const updateContactTags = async (
  body: any,
  url: string = 'contacts-tags'
) => {
  const { data } = await axios.post(`/${url}`, body)
  return data.data
}

export const deleteContacts = async (body: { ids: number[] }) => {
  const { data } = await axios.post(`/delete-contacts`, body)
  return data.data
}

export const downloadContacts = async (body: any, config?: any) => {
  const { data } = await axios.post(`/export-contacts`, body, config)
  return data
}

export const uploadContacts = async (formData: FormData) => {
  const { data } = await axios.post(`/import-contacts`, formData)
  return data
}

export const checkCanSendCustomMessage = async (id: any) => {
  const { data } = await axios.get(`/contacts/${id}/can-send-custom-message`)
  return data.data
}

// Contact Details

// -- Appointment
export const addAppointment = async (body: any) => {
  const { data } = await axios.post(`/appointments`, body)
  return data.data
}

export const getAppointments = async (id: number, lang?: string) => {
  const { data } = await axios.get(`/calendar-appointment?contact=${id}`, { params: { lang } })
  return data.data
}

export const getContactAppointments = async (id: number, lang?: string) => {
  const { data } = await axios.get(`/appointment_list?contact=${id}`, { params: { lang } })
  return data.data
}

export const getRecentActivities = async (id: number, lang?: string) => {
  const { data } = await axios.get(`/activities/${id}`, { params: { lang } })
  return data.data
}

// -- Email
export const sendMail = async (formData: any) => {
  const { data } = await axios.post(`/email-logs`, formData)
  return data.data
}

export const getMailLogs = async (id: number, lang?: string) => {
  const { data } = await axios.get(`/email-logs?contact_id=${id}`, { params: { lang } })
  return data.data
}

export const deleteMailLog = async (id: number) => {
  const { data } = await axios.delete(`/email-logs/${id}`)
  return data.data
}

export const updateEmailLog = async (id: number, body: any) => {
  const { data } = await axios.put(`/email-logs/${id}`, body)
  return data.data
}

export const verifyEmail = async (body: any) => {
  const { data } = await axios.post(`/check-email`, body)
  return data
}

// -- Message
export const getMessagesLogs = async (id: number, type: string, params?: any) => {
  const { data } = await axios.get(`/message-logs/${id}?type=${type}`, { params })
  return data
}

export const getNoteLogs = async (id: number, lang?: string) => {
  const { data } = await axios.get(`/notes?contact_id=${id}`, { params: { lang } })
  return data.data
}

export const getTasksLogs = async (id: number, lang?: string) => {
  const { data } = await axios.get(`/tasks?contact_id=${id}`, { params: { lang } })
  return data.data
}


export const sendMessage = async (body: any) => {
  const { data } = await axios.post(`/message-log`, body)
  return data.data
}

export const getApprovedWhatsAppTemplates = async (lang?: string) => {
  const { data } = await axios.get(`/whatsapp-templates/approved`, { params: { lang } })
  return data.data
}

export const getApprovedWhatsAppTemplatesById = async (id: any) => {
  const { data } = await axios.get(`/whatsapp-templates/${id}`)
  return data.data
}

// -- Notes
export const addNotes = async (body: any) => {
  const { data } = await axios.post(`/notes`, body)
  return data.data
}

export const getNotes = async (id: number, id_type: string, params?: any) => {
  const { data } = await axios.get(`/notes?${id_type}=${id}`, { params })
  return data
}

export const getNotesList = async (id: number, id_type: string, lang?: string) => {
  const { data } = await axios.get(`/notes?${id_type}=${id}`, { params: { lang } })
  return data.data
}

export const deleteNote = async (id: number) => {
  const { data } = await axios.delete(`/notes/${id}`)
  return data.data
}

// -- Task
export const addTask = async (body: any) => {
  const { data } = await axios.post(`/tasks`, body)
  return data.data
}

export const getTasks = async (id: number, id_type: string, params?: any) => {
  const { data } = await axios.get(`/tasks?${id_type}=${id}`, { params })
  return data
}

export const deleteTask = async (id: number) => {
  const { data } = await axios.delete(`/tasks/${id}`)
  return data.data
}

// -- Document
export const addDocument = async (body: any, id: number) => {
  const { data } = await axios.post(`/contact-documents/${id}`, body)
  return data.data
}

export const deleteDocument = async (id: number, body: any) => {
  const { data } = await axios.delete(`/contact-documents/${id}`, {
    data: body,
  })
  return data.data
}

// -- Calls
export const getCallLogs = async (id: number, params?: any) => {
  const { data } = await axios.get(`/calls?contact_id=${id}`, { params })
  return data
}

export const makeCall = async (body: any) => {
  const { data } = await axios.post(`/calls/make`, body)
  return data.data
}

export const deleteCallLog = async (id: number) => {
  const { data } = await axios.delete(`/calls/${id}`)
  return data.data
}

export const endCall = async (callId: number) => {
  const { data } = await axios.post(`/calls/${callId}/end`)
  return data.data
}

export const muteCall = async (callId: number) => {
  const { data } = await axios.post(`/calls/${callId}/mute`)
  return data.data
}

export const unMuteCall = async (callId: number) => {
  const { data } = await axios.post(`/calls/${callId}/unmute`)
  return data.data
}

export const getCallTwilioToken = async () => {
  const { data } = await axios.get(`/twilio/token`)
  return data.token
}

type UpdateProfileParams = {
  file: File | null // the actual file
  type: string // e.g., "Update"
}

export const updateProfilePicture = async (
  id: number,
  params: UpdateProfileParams
) => {
  const formData = new FormData()
  if (params.file) {
    formData.append('profile_picture', params.file) // ✅ match server field name
  }
  formData.append('type', params.type)

  const { data } = await axios.post(`/contact-profile-picture/${id}`, formData)
  return data.data
}
