// types/qmi.ts

// Design File Interface
export interface DesignFile {
  id: number
  title: string
  category: string
  category_name: string
  sort_order: number
  is_online: string
  file_name: string
  file_url: string
}

// Home Design Story Interface
export interface HomeDesignStory {
  id: number
  title: string
}

// Extended Home Design Interface with files
export interface HomeDesign {
  id: number
  name: string
  design_code: string
  square_footage: string
  number_of_bedrooms: string
  number_of_bathrooms: string
  garage_capacity: number
  // Additional fields that might be needed
  product_type?: string
  status_id?: number
  home_design_story_id?: number
  starting_price?: string | null
  end_price?: string | null
  plan_description?: string | null
  virtual_walkthrough?: string | null
  video_url?: string | null
  brochure?: string | null
  homeDesignStory?: HomeDesignStory
  files?: DesignFile[] // Add files array for PDF generation
}

// Location Interfaces
export interface City {
  id: number
  name: string
  state_id: number
}

export interface State {
  id: number
  name: string
}

export interface Country {
  id: number
  name: string
  iso_code: string
}

export interface Community {
  id: number
  name: string
  marketing_name: string
  address: string
  city: City
  state: State
  country: Country
  zip_code: string
}

export interface LotStatus {
  id: number
  name: string
  slug: string
  color: string
}

// Main QmiLot Interface (extended with employee fields for table)
export interface QmiLot {
  id: number
  lot_number: string
  community_id: number
  home_design_id: number
  phase: string
  lot_status_id: number
  address: string
  lot_size: string
  lot_size_acres: string
  lot_facing: string
  bedrooms: string
  bathrooms: string
  garage_capacity: string
  home_design_story_id: number
  base_price: string
  lot_premium_price: string
  total_price: string
  reservation_fee: string
  hoa_fees: string
  buyer_id: number
  sales_agent_id: number
  contract_date: string
  closing_date: string
  is_qmi: number
  community: Community
  home_design: HomeDesign
  lot_status: LotStatus
  lot_images: any[]

  // Employee fields for table display (if needed)
  employeeId?: string
  first_name?: string
  last_name?: string
  personal_email?: string
  job_title?: string
  city?: string
  state?: string
  country?: string
  profile_picture?: string
  status?: string
}

export interface QmiResponse {
  data: QmiLot[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
  links: any[]
}

export interface QmiFilters {
  page?: number
  search?: string
  community?: string
  status?: string
  home_design?: string
  per_page?: number
  limit?: number
  category_ids?: string
  is_online?: boolean
}
