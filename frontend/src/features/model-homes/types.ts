// types/community.ts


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
  sort_order: number
  is_online: string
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
