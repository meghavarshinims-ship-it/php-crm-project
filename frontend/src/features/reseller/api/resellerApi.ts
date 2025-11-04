import axios from "axios"

export interface Reseller {
  id: number
  name: string
  contact_person: string
  email: string
  phone_number: string
  reseller_logo?: string
  created_at: string
  no_of_companies?: number
}

export interface ResellerListResponse {
  success: boolean
  data: Reseller[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
  links: {
    first: string | null
    last: string | null
    prev: string | null
    next: string | null
  }
}

/**
 * Get reseller list with pagination and optional search
 */
export const getResellers = async (
  page = 1,
  searchQuery = ""
): Promise<ResellerListResponse> => {
  const { data } = await axios.get("/resellers/list", {
    params: { page, search: searchQuery },
  })
  return data
}

/**
 * Get single reseller by ID
 */
export const getResellerById = async (id: number): Promise<Reseller> => {
  const { data } = await axios.get(`/resellers/${id}`)
  return data.data
}

/**
 * Create a new reseller
 */
export const createReseller = async (formData: FormData): Promise<Reseller> => {
  const { data } = await axios.post("/resellers/create", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data.data || data
}

/**
 * Update an existing reseller
 */
export const updateReseller = async (
  id: number,
  reseller: Partial<Reseller> | FormData
): Promise<Reseller> => {
  const { data } = await axios.post(`/resellers/update/${id}`, reseller, {
    headers: { "Content-Type": reseller instanceof FormData ? "multipart/form-data" : "application/json" },
  })
  return data.data || data
}

/**
 * Delete a reseller by ID
 */
export const deleteReseller = async (id: number): Promise<void> => {
  await axios.delete(`/resellers/delete/${id}`)
}
