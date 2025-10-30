import axios from "axios"

// 🧩 Company model (matches your API structure)
export interface Company {
  company_id: number
  company_email: string
  contact_person: string | null
  mobile_number: string
  reseller_name: string | null
  package: string | null
  user_count: number
  status: string
}

// 🧩 Generic option item for dropdowns
export interface OptionItem {
  value: string | number
  label: string
}

// 🧩 Pagination meta data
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

export interface CompanyListResponse {
  success: boolean
  message: string
  data: Company[]
  meta: Meta
  links?: PaginationLinks
}

export const getCompanies = async (
  page = 1,
  searchQuery = ""
): Promise<CompanyListResponse> => {
  const { data } = await axios.get("/companies", {
    params: { page, search: searchQuery },
  })
  console.log(data)
  return data

}