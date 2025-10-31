import axios from "axios"

// 🧩 Email Template model (returned by backend)
export interface EmailTemplate {
  id: number
  name: string
  subject: string
  html_content: string
  email_template_folder_id?: string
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

// ✅ Get single email template by ID
export const getEmailTemplateById = async (id: number): Promise<EmailTemplate> => {
  const { data } = await axios.get(`/email-templates/${id}`)
  return data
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
export const getEmailTemplates = async (
  page = 1,
  searchQuery = ""
): Promise<EmailTemplateListResponse> => {
  const { data } = await axios.get("/email-templates", {
    params: { page, search: searchQuery },
  })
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

// 🧩 ------------------------------
// 🧩 Folder API (Added Below)
// 🧩 ------------------------------

// 🧩 Folder model
export interface EmailFolder {
  id: number
  name: string
  updated_at?: string
  updated_by?: string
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
}

// ✅ Get all folders
// export const getEmailFolders = async (): Promise<EmailFolderListResponse> => {
//   const { data } = await axios.get("/email-template-folders")
//   console.log("Fetched email folders:", data)
//   return data
// }

export const getEmailFolders = async (
  page = 1,
  searchQuery = ""
): Promise<EmailFolderListResponse> => {
  const { data } = await axios.get("/email-template-folders", {
    params: { page, search: searchQuery },
  })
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
