
import axios from "axios"


export interface Meta {
  current_page: number
  last_page: number
  per_page: number
  total: number
  summary?: {
    over_total?: number | string;
    over_total_date:string | null
    over_paid_amount?: number | string;
    over_paid_amount_date?:string | null
    un_paid_amount?: number | string;
    un_paid_date?: string | null
    due_in_7_days?: number | string;
    due_in_7_days_date?:string | null
  };
}



export interface PaginationLinks {
  first: string | null
  last: string | null
  prev: string | null
  next: string | null
}

export interface InvoiceListResponse {
  success: boolean
  data: Invoice[]
  meta: Meta
  links: PaginationLinks
}

export interface Invoice {
  id: number;
  company_id: number;
  company_name:string
  total_amount: string;        // backend returns string
  paid_amount: string;         // backend returns string
  created_date: string;
  due_days: number;
  due_date: string;
  email_sent_at: string | null;
  status: "paid" | "unpaid" | "partially_paid" | "overdue";
  payment_method: string | null;
  payment_date: string | null; // API returns "-" sometimes
  tax_percentage: string;
  billing_frequency: "monthly" | "quarterly" | "yearly";
  billing_type: "flat" | "employee_count_based";

  fixed_price: string;
  price_per_employee: string;
  number_of_employees: number;

  invoice_notes: string | null;

  created_at: string;
  updated_at: string;
}

export interface LastPayment {
  amount?: number | null
  date?: string | null
}

export interface InvoiceDetails {
  amount_due?: number | null
  due_date?: string | null
  last_payment?: LastPayment | null
  status?: 'paid' | 'partially_paid' | 'Overdue' | 'unpaid'
  stripe_checkout_link?: string | null
  can_make_payment?: boolean
  total_paid_all_invoices: number
  invoice_id: number
}

export const getInvoices = async (
  page = 1,
  searchQuery: string,
  tab: string,
  lang?: string,
  company_id?: number, // <-- new optional param
): Promise<InvoiceListResponse> => {
  const params: any = { page, q: searchQuery, tab }
  if (company_id) params.company_id = company_id // pass company_id if available
  if (lang) params.lang = lang
  const { data } = await axios.get("/invoice/getlist", { params })
  return data
}

export const createPayment = async (payload: Record<string, any>): Promise<InvoiceListResponse> => {
  const { data } = await axios.post(`/stripe/payments`, payload);
  return data;
};


export const getInvoiceById = async (invoice_id:number): Promise<InvoiceListResponse> => {
  const { data } = await axios.get(`invoice/${invoice_id}`);
  return data;
};

export const sendInvoiceRemainder = async (invoice_id:number) => {
  const { data } = await axios.get(`remainder/invoice/${invoice_id}`);
  return data;
};

export const getInvoiceDetails = async (company_id?: number): Promise<InvoiceDetails> => {
  const params: Record<string, any> = {};
  if (company_id) params.company_id = company_id;
  const { data } = await axios.get('/invoice-details', { params });
  return data.data ?? {};
};

export const downloadInvoicePDFApi = async (id: number) => {
  const response = await axios.get(`/pdf_download/${id}`, {
    responseType: "blob",
     headers: {
      Accept: 'application/pdf',
    },
  });
  return response;
};
