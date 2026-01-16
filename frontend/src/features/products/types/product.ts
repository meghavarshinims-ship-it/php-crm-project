export interface Product {
 id: number
  product_code: string
  product_name: string
  vendor_name?: string
  unit_price?: string
  commission_rate?: string
  quantity_in_stock?: string
  qty_ordered?: string
  reorder_level?: string
  quantity_in_demand?: string
  description?: string

  is_active: boolean
  manufacturer?: string
  category_id?: number
  tax?: string
  charge_unit?: string

  owner_id?: number
  handler_id?: number
  taxable?: boolean

  sales_start_date?: string
  sales_end_date?: string
  support_start_date?: string
  support_end_date?: string
  image_url?: string
  owner?: {
    id: number
    first_name: string
    last_name: string
  }
  created_at?: string
  updated_at?: string
  // Add other fields as necessary from the API response
}
export interface Employee {
  id: number
  first_name: string
  last_name: string
}
