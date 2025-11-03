import axios from "axios"

export interface Reseller {
  id: number
  name: string
  contact_person: string
  email: string
  phone: string
  created_at: string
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
  return data.data || data
}

/**
 * Create a new reseller (returns full backend response including reseller_id, company, user, and employee)
 */
export const createReseller = async (formData: FormData): Promise<any> => {
  const { data } = await axios.post("/resellers/register", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })

  console.log("Created reseller:", data)

  // Validate backend response
  if (!data?.data?.reseller?.id) {
    throw new Error("Invalid response: missing reseller ID")
  }

  return data // full response (reseller, company, user, employee)
}

/**
 * Update an existing reseller
 */
export const updateReseller = async (
  id: number,
  reseller: Partial<Reseller> | FormData
): Promise<Reseller> => {
  if (reseller instanceof FormData) reseller.append("_method", "PUT")

  const { data } = await axios.put(`/resellers/update/${id}`, reseller, {
    headers: {
      "Content-Type":
        reseller instanceof FormData
          ? "multipart/form-data"
          : "application/json",
    },
  })
  return data.data || data
}

/**
 * Delete a reseller by ID
 */
export const deleteReseller = async (id: number): Promise<void> => {
  await axios.delete(`resellers/delete/${id}`)
}
