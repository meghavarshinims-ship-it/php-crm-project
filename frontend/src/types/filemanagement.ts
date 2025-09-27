// types/filemanagement.ts
export interface FileRecord {
  id: number
  title: string
  category: string
  sort_order: number
  is_online: string
  file_name: string
  file_url: string
  created_at: string
  updated_at: string
}

export interface FileManagementResponse {
  code: number
  message: string
  data: {
    data: FileRecord[]
    meta: PaginationMeta
    links: PaginationLink[]
  }
}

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

export interface FileFilters {
  search: string
  category: string
  status: string
  page: number
}
