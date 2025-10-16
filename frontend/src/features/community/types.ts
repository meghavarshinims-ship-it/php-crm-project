// types/community.ts

export interface CommunityResponse {
  code: number
  message: string
  data: Community[]
  meta: Meta
  links: Link[]
}
interface City {
  id: number
  state_id: number
  name: string
}

export interface salesAgent {
  first_name: string
  last_name: string
}


export interface OptionHomeDesign {
  id: string
  name: string
}

export interface Community {
  id: number
  name: string
  marketing_name: string | null
  product_type_category_id: number | null
  video_url: string | null
  home_price_range: string | null
  status_id: number | null
  status_c: number
  price_range_id: number | null
  overview: string | null
  description: string | null
  phone: string | null
  fax: string | null
  address: string | null
  country_id: number | null
  state_id: number | null
  city_id: number | null
  zip_code: string | null
  region_id: number | null
  latitude: string | null
  longitude: string | null
  driving_directions: string | null
  key_selling_points: string | null
  community_amenities: string | null
  hoa_company: string | null
  hoa_due: string | null
  hoa_coverage: string | null
  hoa_contact: string | null
  nearest_school: string | null
  nearest_supermarket: string | null
  hospitals: string | null
  code: string | null
  highlights: string | null
  starting_price: string | null
  page_url: string | null
  available_specs: string | null
  logo: string | null
  city: City | null
  country: string | null
  state: string | null
  region: string | null
  priceRange: string | null
  status: Status
  available_lots:number,
  productTypeCategory: string | null
  homeDesigns: any[] // adjust if API provides structure
  otherCommunities: any[]
  modelHomes: any[]
  communityTypes: any[]
  salesAgent: salesAgent | null
}

export interface Status {
  id: number
  status: string
}

export interface Meta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export interface Link {
  url: string | null
  label: string
  page: number | null
  active: boolean
}

export interface StatusResponse {
  code: number
  message: string
  data: Status[]
  meta: Meta
  links: Link[]
}

export interface Status {
  id: number
  status: string
}

export interface FileItem {
  id: number
  title: string
  category: string
  category_id: number | null
  category_name: string | undefined
  sort_order: number
  is_online: string | boolean
  file_name: string
  file_url: string
}

export interface CategoryResponse {
  code: number
  message: string
  data: Category[]
}

export interface Category {
  id: number
  name: string
  image_size: string
}

export function getGalleryType(type: string) {
  switch (type) {
    case 'community':
      return 'community-file-management';
    case 'home_design':
      return 'home-design-file-management';
    default:
      return 'lot-file-management';
  }
}