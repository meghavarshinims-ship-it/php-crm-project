import axios from "axios"

export interface Company {
  id: number
  name: string
  number_of_count:number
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
  billing_users?: string
  id?: number
  company_id: number
  company_name?: string
  billing_frequency: string
  billing_type: string
  cost: number
  billing_month?: number | null;
  billing_date: number
  billing_due_days: number
  tax_percentage: number
  invoice_notes?: string
  created_at?: string
  updated_at?: string
  total: number;
}

export interface BillingListResponse {
  success: boolean
  data: Billing[]
  meta: Meta
  links: PaginationLinks
}

export const getBills = async (page = 1 , searchQuery: string, lang?: string): Promise<BillingListResponse> => {
  const { data } = await axios.get("/billings/list", {
    params: { page, search: searchQuery, lang },
  }) 
  return data
}

export const getBillById = async (id: number, lang?: string): Promise<Billing> => {
  const { data } = await axios.get(`/billings/${id}`, {
    params: { lang },
  })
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
  billing_frequency_options: OptionItem[]
  billing_type_options: OptionItem[]
  months: OptionItem[]
  month_dates: {[key: number]: number;};
}

export const getBillingFormData = async (reseller_id:number, lang?: string): Promise<BillingFormData> => {
  const { data } = await axios.get(`/billings/add/data?reseller_id=${reseller_id}&lang=${lang}`)
  const payload = data?.data || {}
  return {
    billing_frequency_options: payload.billing_frequency_options || [],
    billing_type_options: payload.billing_type_options || [],
    months: payload.months || [],
    month_dates: payload.month_dates || {},
  }
}


export const getBillingOrganization = async (
  type:string,
  lang?: string
) => {
  const { data } = await axios.get(`/billing-organizations?type=${type}&lang=${lang}`);
  return data || [];
};

export const stopInvoice = async (Id: number) => {
  const { data } = await axios.post(`/billings/${Id}/stop-invoice`);
  return data;
};

export const resumeInvoice = async (Id: number) => {
  const { data } = await axios.post(`/billings/${Id}/resume-invoice`);
  return data;
};