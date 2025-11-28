export interface Folder {
  id: string
  name: string
  assetCount?: number
}

export interface FileItem {
  id: string
  name: string
  type: 'Video' | 'Image' | 'Document' | 'Audio'
  format: string
  size: string
  dimensions?: string
  thumbnail: string
  updatedOn?: string
  url?: string
  mimetype?: string
  date_formatted?: string
  timestamp?: string
    fromType:string | undefined | null
}

export interface FileManagerProps {
  folders?: Folder[]
  files?: FileItem[]
  onSearch?: (query: string) => void
  onSort?: (sortBy: string) => void
  onAddFile?: () => void
  onAddFolder?: () => void
  onDeleteSelected?: () => void
  onFileSelect?: (file: FileItem) => void
  onFolderSelect?: (folder: Folder) => void
}

export type ViewMode = 'grid' | 'list'

export enum STORAGE_PROVIDERS {
  GOOGLE_DRIVE = 'GOOGLE_DRIVE',
  FILESENTRY = 'FILESENTRY',
  NONE = 'none',
}

export type DriveStatusResponse = {
  connected: boolean
  provider: STORAGE_PROVIDERS
}

export interface DriveItem {
  type: 'dir' | 'file'
  path: string
  name: string
  size: number | null
  timestamp: string // ISO date string
  mimetype: string | null
  url: string | null
  webViewLink: string | null
  thumbnailLink: string | null
  asset_count?: number
  fromType:string | undefined | null
}


export interface PaginationMeta {
  total: number
  per_page: number
  page: number
  last_page: number
}
export interface DriveResponse {
  data: DriveItem[]
  total: number
  total_files: number
  total_folders: number
  nextPageToken: string | null
  page: number
  per_page: number
  meta:PaginationMeta
}

export interface DriveFolderItem {
  id: number
  path: string
  name: string
  timestamp?: string 
  title_of_assest?:string
  files_count?: number
}

export interface BreadcrumbItem {
  id: number | string
  name: string
}

export interface DriveResponseFolder {
  folders: DriveFolderItem[]
  breadcrumbs:BreadcrumbItem[]
  current_folder: string
  current_folder_name: string | null
}

export interface TrashFile {
  id: string
  name: string
  mimetype: string
  size: string | null
  modifiedTime: string
}

export interface TrashFilesResponse {
  data: TrashFile[]
  total: number
  nextPageToken: string | null
}

