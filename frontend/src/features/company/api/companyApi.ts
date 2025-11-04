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
}

// 🧩 Payload for creating a new company
export interface CompanyCreatePayload {
  company_name: string
  company_email: string
  mobile_number: string
  company_address: string
  industry: 'general' | 'home-builder'
  password: string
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
  reseller_id = 0
): Promise<CompanyListResponse> => {
  const params: Record<string, any> = { page, search: searchQuery }
  if (reseller_id > 0) params.reseller_id = reseller_id

  const { data } = await axios.get('/companies', { params })
  return data
}

// ✅ Get company by ID
export const getCompanyById = async (id: number): Promise<Company> => {
  const { data } = await axios.get(`/companies/${id}`)
  return data.data || {}
}

// ✅ Create a new company
export const createCompany = async (
  company: CompanyCreatePayload
): Promise<Company> => {
  const { data } = await axios.post('/companies/create', company)
  return data
}

// ✅ Update a company
export const updateCompany = async (
  id: number,
  company: Partial<Company>
): Promise<Company> => {
  const { data } = await axios.put(`/companies/update/${id}`, company)
  return data
}

// ✅ Delete a company
export const deleteCompany = async (id: number): Promise<void> => {
  await axios.delete(`/companies/delete/${id}`)
}
