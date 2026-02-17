import axios from "axios"

export interface Reseller {
  id: number
  name: string
  contact_person: string
  email: string
  phone_number: string
  created_at: string
  reseller_logo: string
  favicon:string | null
  business_name: string
  business_niche: string
  business_phone: string
  address: string 
  zip: string
  country_id?: number
  state_id?: number
  city_id?: number
  no_of_companies: number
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

// Get reseller list with pagination and optional search
export const getResellers = async (
  page = 1,
  searchQuery = "",
  lang?: string,
  sortBy: string = "created_at",
  sortOrder: "asc" | "desc" = "desc",
  limit: number = 25
): Promise<ResellerListResponse> => {
  const { data } = await axios.get("/resellers/list", {
    params: { 
      page, 
      search: searchQuery, 
      lang,
      sort_by: sortBy,
      sort_order: sortOrder,
      limit
    },
  })
  return data
}

// Get single reseller by ID
export const getResellerById = async (id: number): Promise<Reseller> => {
  const { data } = await axios.get(`/resellers/${id}`)
  return data.data || data
}

// Create a new reseller
export const createReseller = async (formData: FormData): Promise<any> => {
  const { data } = await axios.post("/resellers/register", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })

  if (!data?.data?.reseller?.id) {
    throw new Error("Invalid response: missing reseller ID")
  }

  return data
}

// Update an existing reseller
export const updateReseller = async (
  id: number,
  reseller: Partial<Reseller> | FormData
): Promise<Reseller> => {
  if (reseller instanceof FormData) reseller.append("_method", "PUT")

  const { data } = await axios.post(`/resellers/update/${id}`, reseller, {
    headers: {
      "Content-Type":
        reseller instanceof FormData
          ? "multipart/form-data"
          : "application/json",
    },
  })

  return data.data || data
}

// Delete a reseller by ID
export const deleteReseller = async (id: number): Promise<void> => {
  await axios.delete(`resellers/delete/${id}`)
}

export const getCountries = async (lang?: string) => {
  const { data } = await axios.get(`resellers/countries`, { params: { lang } })
  return data.data.map((country: any) => ({
    label: country.name,
    value: String(country.id), // convert to string
  }))
}

export const getStatesByCountry = async (countryId: number, lang?: string) => {
  const { data } = await axios.get(`resellers/states/${countryId}`, { params: { lang } })
  return data.data.map((state: any) => ({
    label: state.name,
    value: String(state.id), // string
  }))
}

export const getCitiesByState = async (stateId: number, lang?: string) => {
  const { data } = await axios.get(`resellers/cities/${stateId}`, { params: { lang } })
  return data.data.map((city: any) => ({
    label: city.name,
    value: String(city.id), // string
  }))
}

