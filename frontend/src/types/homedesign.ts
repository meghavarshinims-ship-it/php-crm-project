// Individual home design
export interface HomeDesign {
  id: number
  name: string
  design_code: string
  product_type: string | number
  status_id: number
  square_footage: number | null
  number_of_bedrooms: number | null
  number_of_bathrooms: number | null
  garage_capacity: number | null
  home_design_story_id: number | null
  starting_price: number | null
  end_price: number | null
  plan_description: string | null
  virtual_walkthrough: string | null
  video_url: string | null
  brochure: string | null

  status: {
    id: number
    name: string
  } | null

  homeDesignStory: {
    id: number
    title: string
  } | null
   homeDesignSeries: {
    id: number
    title: string
  } | null

  communities: {
    id: number
    name: string
    marketing_name: string
  }[]
}

// Formatted version if you need for UI
export interface FormattedHomeDesign {
  id: number
  name: string
  designCode: string
  story: string
  status: string
  communities: string[]
  brochureUrl: string | null
}

// Raw API response (for paginated endpoints)
export interface RawHomeDesignResponse {
  code: number
  message: string
  data: HomeDesign[]
  meta: PaginationMeta
  links: PaginationLink[]
}

// Pagination metadata
export interface PaginationMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export interface PaginationLink {
  url: string | null
  label: string
  page: number | null
  active: boolean
}

export interface Filters {
  search: string
  community: string
  story: string
  status_get: string
  page: number
}
