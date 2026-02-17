import axios from 'axios'

export interface Company {
  id: number
  name: string
  email: string
  phone: string
  address: string
  industry?: string
  status?: string
  created_at?: string
  updated_at?: string
  reseller_id?: number | null
  country_code?: number | null
  crm_type?: string
  contact_person?: string
  timezone_id?: number
  logo?: string | File | null
  favicon?: string | File | null
}

// 🧩 Payload for creating a new company
export interface CompanyCreatePayload {
  name: string
  email: string
  phone: string
  address: string
  identifier?: string
  crm_type?: string
  contact_person?: string
  status?: string
  timezone_id?: number
  reseller_id?: number | null
  password?: string
  logo?: string | File | null
}
// 🧩 Pagination metadata
export interface Meta {
  current_page: number
  last_page: number
  per_page: number
  total: number
  next_cursor?: string | null
  prev_cursor?: string | null
}

export interface PaginationLinks {
  first?: string | null
  last?: string | null
  prev?: string | null
  next?: string | null
}

// 🧩 Company list response
export interface CompanyListResponse {
  success: boolean
  message?: string
  data: Company[]
  meta: Meta
  links?: PaginationLinks
}
// ✅ Get paginated companies
export const getCompanies = async (
  page = 1,
  searchQuery = '',
  reseller_id = 0,
  lang?: string,
  sortBy: string = 'created_at',
  sortOrder: 'asc' | 'desc' = 'desc',
  limit: number = 25 // Default limit
): Promise<CompanyListResponse> => {
  const params: Record<string, any> = {
    page,
    search: searchQuery,
    lang,
    sort_by: sortBy,
    sort_order: sortOrder,
    limit: limit // Changed from per_page to limit to matches Contact API pattern
  }
  if (reseller_id > 0) params.reseller_id = reseller_id
  const { data } = await axios.get('/companies', { params })
  return data
}

// ✅ Get company by ID
export const getCompanyById = async (id: number): Promise<Company> => {
  const { data } = await axios.get(`/companies/info/${id}`)
  return data.data?.company || {}
}

// ✅ Create a new company
// api/companyApi.ts
export const createCompany = async (
  company: CompanyCreatePayload | FormData
): Promise<Company> => {
  const { data } = await axios.post('/companies/create', company, {
    headers: company instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  })
  return data
}

// ✅ Update a company
export const updateCompany = async (
  id: number,
  company: Partial<Company> | FormData
): Promise<Company> => {
  const { data } = await axios.post(`/companies/update/${id}`, company, {
    headers: company instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  })
  return data
}

// ✅ Delete a company
export const deleteCompany = async (id: number): Promise<void> => {
  await axios.delete(`/companies/delete/${id}`)
}

export const getResellers = async (lang: string): Promise<{ id: number; name: string }[]> => {
  const { data } = await axios.get("/resellers/list", { params: { lang, limit: 'all' } })
  // Make sure we extract and normalize properly
  const payload = data?.data || []
  return payload.map((r: any) => ({
    id: r.id,
    name: r.name || "N/A",
  }))
}

// 🧩 Contact interface
export interface Contact {
  id: number
  name: string
  email: string
  phone: string
  created_at?: string
  profile_picture?: string
}

// ✅ Get company contacts
export const getCompanyContacts = async (id: number): Promise<Contact[]> => {
  const { data } = await axios.get(`/companies/${id}/contacts`)
  return data.data || []
}

// ✅ Get company login URL
export const getCompanyLoginUrl = async (id: number): Promise<string> => {
  const { data } = await axios.get(`/companies/${id}/login-url`)
  return data.url
}
