import axios from "axios"

// 🧩 Email Template model (returned by backend)
export interface EmailTemplate {
  id: number
  name: string
  subject: string
  html_content: string
  email_template_folder_id?: string | number
  updated_at?: string
  updated_by?: string
}

// 🧩 Payload for creating a new email template
export interface EmailTemplateCreatePayload {
  name: string
  subject: string
  html_content: string
  email_template_folder_id?: string
}

// ✅ Update an existing email template
export interface EmailTemplateUpdatePayload {
  name: string
  subject: string
  html_content: string
  email_template_folder_id?: string
}

export const updateEmailTemplate = async (
  id: number,
  payload: EmailTemplateUpdatePayload
): Promise<EmailTemplate> => {
  const { data } = await axios.put(`/email-templates/${id}`, payload)
  return data
}

export const getEmailTemplateById = async (id: number): Promise<EmailTemplate> => {
  const { data } = await axios.get(`/email-templates/${id}`)
  console.log("List Template ID:", data)
  return data.data // 👈 your backend wraps data inside "data"
}

// 🧩 Pagination metadata
export interface Meta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export interface PaginationLinks {
  first?: string | null
  last?: string | null
  prev?: string | null
  next?: string | null
}

// 🧩 Email template list response
export interface EmailTemplateListResponse {
  success: boolean
  message?: string
  data: EmailTemplate[]
  meta: Meta
  links?: PaginationLinks
}

// ✅ Get paginated email templates
// export const getEmailTemplates = async (
//   page = 1,
//   searchQuery = ""
// ): Promise<EmailTemplateListResponse> => {
//   const { data } = await axios.get("/email-templates", {
//     params: { page, search: searchQuery },
//   })
//   console.log("Fetched email templates:", data)
//   return data
// }

// ✅ Get paginated email templates
export const getEmailTemplates = async (
  page = 1,
  searchQuery = "",
  folderId?: number | string,
  limit?: number
): Promise<EmailTemplateListResponse> => {
  // const params: any = { page, search: searchQuery }
  const params: any = { page }
  if (limit) params.limit = limit;
  
  // ✅ FIX: backend expects ?name= for search
  if (searchQuery) {
    params.name = searchQuery
  }// ✅ FIX: backend expects ?name= for search
  if (searchQuery) {
    params.name = searchQuery
  }

  if (folderId !== undefined && folderId !== null) {
    params.email_template_folder_id = folderId
  }

  const { data } = await axios.get("/email-templates", { params })
  console.log("Fetched email templates:", data)
  return data
}

// ✅ Create a new email template
export const createEmailTemplate = async (
  payload: EmailTemplateCreatePayload
): Promise<EmailTemplate> => {
  const { data } = await axios.post("/email-templates", payload)
  return data
}

// ✅ Delete an email template by ID
export const deleteEmailTemplate = async (id: number): Promise<void> => {
  const { data } = await axios.delete(`/email-templates/${id}`)
  return data
}

// 🧩 ------------------------------
// 🧩 Folder API (Added Below)
// 🧩 ------------------------------

// 🧩 Folder model
export interface EmailFolder {
  id: number
  name: string
  updated_at?: string
  updated_by?: {
      first_name: string
      profile_picture?: string
  }
}

// 🧩 Payload for creating a folder
export interface EmailFolderCreatePayload {
  name: string
}

// 🧩 Folder list response
export interface EmailFolderListResponse {
  success: boolean
  message?: string
  data: EmailFolder[]
  meta: Meta
  links?: PaginationLinks
}

// ✅ Get all folders

// export const getEmailFolders = async (
//   page = 1,
//   searchQuery = ""
// ): Promise<EmailFolderListResponse> => {
//   const { data } = await axios.get("/email-template-folders", {
//     params: { page, search: searchQuery },
//   })
//   console.log("Fetched email folders:", data)
//   return data
// }

export const getEmailFolders = async (
  page = 1,
  searchQuery = "",
  lang?: string,
  limit?: number
): Promise<EmailFolderListResponse> => {
  const params: any = { page, lang  }
  if (limit) params.limit = limit;

  // 👇 backend expects ?name=xxx
  if (searchQuery) {
    params.name = searchQuery
  }

  const { data } = await axios.get("/email-template-folders", { params })

  console.log("Fetched email folders:", data)
  return data
}

// ✅ Create a new folder
export const createEmailFolder = async (
  payload: EmailFolderCreatePayload
): Promise<EmailFolder> => {
  const { data } = await axios.post("/email-template-folders", payload)
  return data
}

// ✅ Delete an email folder by ID
export const deleteEmailFolder = async (id: number): Promise<void> => {
  const { data } = await axios.delete(`/email-template-folders/${id}`)
  return data
}

// ✅ Get folder by ID
export const getEmailFolderById = async (id: number): Promise<EmailFolder> => {
  const { data } = await axios.get(`/email-template-folders/${id}`)
  console.log("Fetched folder by ID:", data)
  return data.data // 👈 adjust based on backend response
}

// 🧩 Update email folder
export const updateEmailFolder = async (id: number, payload: { name: string }) => {
  const response = await axios.put(`/email-template-folders/${id}`, payload)
  return response.data
}