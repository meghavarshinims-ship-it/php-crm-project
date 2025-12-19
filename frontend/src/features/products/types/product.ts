export interface Product {
  id: number
  product_name: string
  product_code?: string
  is_active: boolean
  owner?: {
    id: number
    first_name: string
    last_name: string
  }
  image_url?: string
  created_at?: string
  updated_at?: string
  // Add other fields as necessary from the API response
}
