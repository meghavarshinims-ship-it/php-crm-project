import axios from "axios"

export interface Company {
  id: number
  name: string
  logo?: string | null
  employees_count: number
}

export interface OptionItem {
  value: string | number
  label: string
}

export interface Meta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export interface PaginationLinks {
  first: string | null
  last: string | null
  prev: string | null
  next: string | null
}

export interface Billing {
  id?: number
  company_id: number
  company_name?: string
  billing_frequency: string
  billing_type: string
  cost: number
  billing_month: number
  billing_date: number
  billing_due_days: number
  tax_percentage: number
  invoice_notes?: string
  created_at?: string
  updated_at?: string
}

export interface BillingListResponse {
  success: boolean
  data: Billing[]
  meta: Meta
  links: PaginationLinks
}

export const getBills = async (page = 1 , searchQuery: string): Promise<BillingListResponse> => {
  const { data } = await axios.get("/billings/list", {
    params: { page, search: searchQuery },
  }) 
  console.log('billing data', data)
  return data
}

export const getBillById = async (id: number): Promise<Billing> => {
  const { data } = await axios.get(`/billings/${id}`)
  return data.data || {}
}

export const createBill = async (bill: Billing): Promise<Billing> => {
  const { data } = await axios.post("/billings/create", bill)
  return data
}

export const updateBill = async (
  id: number,
  bill: Partial<Billing>
): Promise<Billing> => {
  const { data } = await axios.put(`/billings/update/${id}`, bill)
  return data
}

export const deleteBill = async (id: number): Promise<void> => {
  await axios.delete(`/billings/delete/${id}`)
}

export interface BillingFormData {
  companies: Company[]
  billing_frequency_options: OptionItem[]
  billing_type_options: OptionItem[]
  months: OptionItem[]
}

export const getBillingFormData = async (reseller_id:number): Promise<BillingFormData> => {
  const { data } = await axios.get(`/billings/add/data?reseller_id=${reseller_id}`)
  const payload = data?.data || {}

  return {
    companies: payload.companies?.map((c: any) => ({
      id: c.id,
      name: c.name || "N/A",
      logo: c.logo || null,
      employees_count: c.employees_count
    })) || [],
    billing_frequency_options: payload.billing_frequency_options || [],
    billing_type_options: payload.billing_type_options || [],
    months: payload.months || [],
  }
}
