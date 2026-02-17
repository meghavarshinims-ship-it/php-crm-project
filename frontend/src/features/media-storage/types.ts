//Image
import jpgFilesentryIcon from "@/assets/filesentry/New/jpg-new.svg"
import jpegFilesentryIcon from "@/assets/filesentry/New/jpeg-new.svg"
import pngFilesentryIcon from "@/assets/filesentry/New/png-new.svg"
import gifFilesentryIcon from "@/assets/filesentry/New/gif-new.svg"
import bmpFilesentryIcon from "@/assets/filesentry/New/bmp-new.svg"
import webpFilesentryIcon from "@/assets/filesentry/New/webp-new.svg"
import svgFilesentryIcon from "@/assets/filesentry/New/svg-new.svg"
//Video
import mp4FilesentryIcon from "@/assets/filesentry/New/mp4-new.svg"
import movFilesentryIcon from "@/assets/filesentry/New/mov-new.svg"
import aviFilesentryIcon from "@/assets/filesentry/New/avi-new.svg"
import mkvFilesentryIcon from "@/assets/filesentry/New/mkv-new.svg"
import wmvFilesentryIcon from "@/assets/filesentry/New/wmv-new.svg"
import flvFilesentryIcon from "@/assets/filesentry/New/flv-new.svg"
//Audio
import mp3FilesentryIcon from "@/assets/filesentry/New/mp3-new.svg"
import wavFilesentryIcon from "@/assets/filesentry/New/wav-new.svg"
import aacFilesentryIcon from "@/assets/filesentry/New/aac-new.svg"
import m4aFilesentryIcon from "@/assets/filesentry/New/m4a-new.svg"
//Documents
import pdfFilesentryIcon from "@/assets/filesentry/New/pdf-new.svg"
import docFilesentryIcon from "@/assets/filesentry/New/doc-new.svg"
import docxFilesentryIcon from "@/assets/filesentry/New/docx-new.svg"
import xlsFilesentryIcon from "@/assets/filesentry/New/xls-new.svg"
import xlsxFilesentryIcon from "@/assets/filesentry/New/xlsx-new.svg"
import pptFilesentryIcon from "@/assets/filesentry/New/ppt-new.svg"
import pptxFilesentryIcon from "@/assets/filesentry/New/pptx-new.svg"
import txtFilesentryIcon from "@/assets/filesentry/New/txt-new.svg"
import zipFilesentryIcon from "@/assets/filesentry/New/zip-new.svg"
import rarFilesentryIcon from "@/assets/filesentry/New/rar-new.svg"
import csvFilesentryIcon from "@/assets/filesentry/New/csv-new.svg"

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
  DROPBOX = 'DROPBOX',
  NONE = 'none',
}

export type DriveStatusResponse = {
  connected: boolean
  provider: STORAGE_PROVIDERS
  is_google_connected?: boolean
  is_dropbox_connected?: boolean
  is_filesentry_connected?: boolean
  current_provider?: STORAGE_PROVIDERS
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
  current_page: number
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
  //Images
  jpg: jpgFilesentryIcon,
  jpeg: jpegFilesentryIcon,
  png: pngFilesentryIcon,
  gif: gifFilesentryIcon,
  bmp: bmpFilesentryIcon,
  webp: webpFilesentryIcon,
  svg: svgFilesentryIcon,
  //Videos
  mp4: mp4FilesentryIcon,
  mov: movFilesentryIcon,
  avi: aviFilesentryIcon,
  mkv: mkvFilesentryIcon,
  wmv: wmvFilesentryIcon,
  flv: flvFilesentryIcon,
  //Audio
  mp3: mp3FilesentryIcon,
  wav: wavFilesentryIcon,
  aac: aacFilesentryIcon,
  m4a: m4aFilesentryIcon,
  //Documents
  pdf: pdfFilesentryIcon,
  doc: docFilesentryIcon,
  docx: docxFilesentryIcon,
  xls: xlsFilesentryIcon,
  xlsx: xlsxFilesentryIcon,
  ppt: pptFilesentryIcon,
  pptx: pptxFilesentryIcon,
  txt: txtFilesentryIcon,
  zip: zipFilesentryIcon,
  rar: rarFilesentryIcon,
  csv: csvFilesentryIcon,
}
// Translation function for storage providers
export const translateStorageProvider = (
  provider: STORAGE_PROVIDERS, 
  t: (key: string, defaultValue?: string) => string
): string => {
  if (provider === STORAGE_PROVIDERS.GOOGLE_DRIVE) {
    return t("assets.google_drive", "Google Drive");
  }
  if (provider === STORAGE_PROVIDERS.FILESENTRY) {
    return t("assets.filesentry", "FileSentry");
  }
  if (provider === STORAGE_PROVIDERS.DROPBOX) {
    return t("assets.dropbox", "Dropbox");
  }

  return provider;
};