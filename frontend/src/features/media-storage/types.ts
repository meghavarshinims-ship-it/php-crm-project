import aviFilesentryIcon from "@/assets/filesentry/avi.svg"
import bmpFilesentryIcon from "@/assets/filesentry/bmp.svg"
import docFilesentryIcon from "@/assets/filesentry/doc.svg"
import flvFilesentryIcon from "@/assets/filesentry/flv.svg"
import gifFilesentryIcon from "@/assets/filesentry/gif.svg"
import jpegFilesentryIcon from "@/assets/filesentry/jpeg.svg"
import jpgFilesentryIcon from "@/assets/filesentry/jpg.svg"
import movFilesentryIcon from "@/assets/filesentry/mov.svg"
import mp3FilesentryIcon from "@/assets/filesentry/mp3.svg"
import mp4FilesentryIcon from "@/assets/filesentry/mp4.svg"
import pdfFilesentryIcon from "@/assets/filesentry/pdf.svg"
import pngFilesentryIcon from "@/assets/filesentry/png.svg"
import pptFilesentryIcon from "@/assets/filesentry/ppt.svg"
import pptxFilesentryIcon from "@/assets/filesentry/pptx.svg"
import rarFilesentryIcon from "@/assets/filesentry/rar.svg"
import txtFilesentryIcon from "@/assets/filesentry/txt.svg"
import wavFilesentryIcon from "@/assets/filesentry/wav.svg"
import xlsFilesentryIcon from "@/assets/filesentry/xls.svg"
import zipFilesentryIcon from "@/assets/filesentry/zip.svg"
import csvFilesentryIcon from "@/assets/filesentry/csv.svg"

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
  id:string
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

export const fileIcons: Record<string, string> = {
  avi: aviFilesentryIcon,
  bmp: bmpFilesentryIcon,
  doc: docFilesentryIcon,
  flv: flvFilesentryIcon,
  gif: gifFilesentryIcon,
  jpeg: jpegFilesentryIcon,
  jpg: jpgFilesentryIcon,
  mov: movFilesentryIcon,
  mp3: mp3FilesentryIcon,
  mp4: mp4FilesentryIcon,
  pdf: pdfFilesentryIcon,
  png: pngFilesentryIcon,
  ppt: pptFilesentryIcon,
  pptx: pptxFilesentryIcon,
  rar: rarFilesentryIcon,
  txt: txtFilesentryIcon,
  wav: wavFilesentryIcon,
  xls: xlsFilesentryIcon,
  csv: csvFilesentryIcon,
  zip: zipFilesentryIcon,
}