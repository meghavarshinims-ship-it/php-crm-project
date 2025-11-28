'use client'

import { useState } from 'react'
import {
  Download,
  File,
  FileImage,
  FileVideo,
  LoaderCircle,
  MoreVertical,
  PencilLine,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useMediaStorage } from '../context/media-storage-context'
import { useDeleteFile } from '../hooks/useDeleteFile'
import { useDeletePermanent } from '../hooks/useDeletePermanent'
import { useRenameFile } from '../hooks/useRenameFile'
import { useRestoreFile } from '../hooks/useRestoreFile'
import { FileItem } from '../types'
import { DeleteConfirmDialog } from './delete-confirm-dialog'
import { FilePreviewModal } from './file-preview'
import { RenameDialog } from './rename-dialog'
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

const fileIcons: Record<string, string> = {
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
  zip: zipFilesentryIcon,
}

type Props = {
  files: FileItem[]
  isTrashEnabled?: boolean
}

const FileIcon = ({
  type,
  thumbnail,
  format,
}: {
  type: string
  thumbnail?: string
  format?: string
}) => {
  const [isError, setIsError] = useState(false)

  const onError = () => {
    setIsError(true)
  }

  if (isError || !thumbnail) {
    switch (type) {
      case 'Video':
        return (
          <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-100'>
            <FileVideo className='h-5 w-5 text-[var(--crm-btn-color)] stroke-[1] ' />
          </div>
        )
      case 'Image':
        return (
          <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-100'>
            <FileImage className='h-5 w-5 text-[var(--crm-btn-color)] stroke-[1]' />
          </div>
        )
      default:
        return (
          <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-100'>
            <File className='h-5 w-5 text-[var(--crm-btn-color)] stroke-[1]' />
          </div>
        )
    }
  }
  if (thumbnail) {
    return (
      <img
        src={thumbnail || fileIcons[format?.toLowerCase() || ''] || '/placeholder.svg'}
        alt='File thumbnail'
        className='h-10 w-10 rounded object-cover'
        //onError={onError}
        onError={() => {
          //console.log("Thumbnail load failed, error set to true");
          onError();
        }}
      />
    )
  }

  switch (type) {
    case 'video':
      return (
        <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-100'>
          <FileVideo className='h-5 w-5 text-[var(--crm-btn-color)] stroke-[1]' />
        </div>
      )
    case 'image':
      return (
        <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-100'>
          <FileImage className='h-5 w-5 text-[var(--crm-btn-color)] stroke-[1]' />
        </div>
      )
    default:
      return (
        <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-100'>
          <File className='h-5 w-5 text-[var(--crm-btn-color)] stroke-[1]' />
        </div>
      )
  }
}

export function FilesTable({ files, isTrashEnabled }: Props) {
  const { handleDownloadFile } = useMediaStorage()


  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  //const [selectAll, setSelectAll] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null)

  const [isRenameOpen, setIsRenameOpen] = useState(false)
  const [isLoading, setLoading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null)

  const [confirmDeleteDialog, setConfirmDeleteDialog] = useState(false)

  const { mutateAsync: rename } = useRenameFile()
  const { mutateAsync: deleteFile } = useDeleteFile('file')
  const { mutateAsync: restore, isPending: loadingRestore } = useRestoreFile()
  const { mutateAsync: deletePermanent, isPending: loadingDelete } =
    useDeletePermanent()

  /*const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked)
    if (checked) {
      setSelectedFiles(files.map((file) => file.id))
    } else {
      setSelectedFiles([])
    }
  }*/

  const handleSelectFile = (fileId: string, checked: boolean) => {
    if (checked) {
      setSelectedFiles((prev) => [...prev, fileId])
    } else {
      setSelectedFiles((prev) => prev.filter((id) => id !== fileId))
     // setSelectAll(false)
    }
  }

  const handleFilePreview = (file: FileItem) => {
    setPreviewFile(file)
    setIsPreviewOpen(true)
  }

  const handleRename = async (newName: string) => {
    if (!selectedFile) return
    try {
      setLoading(true)
      await rename({ id: selectedFile.id, name: newName })
      setIsRenameOpen(false)
      toast.success('File renamed successfully!', { duration: 3000 })
    } catch (error) {
      console.log('Rename error:', error)
      toast.error('Failed to rename file. Please try again.', {
        duration: 3000,
      })
    } finally {
      setLoading(false)
      setSelectedFile(null)
    }
  }

  const handleRestore = async (file: FileItem) => {
    try {
      await restore(file.id)
      toast.success('File restored successfully!.', {duration:3000})
    } catch (error) {
      console.log(error)
      toast.error('Failed to restore folder. Please try again.', {
        duration: 3000,
      })
    } finally {
      // setActionsOpen(false)
    }
  }

  const handleDeletePermanent = async () => {
    try {
      if (!selectedFile) return
      await deletePermanent(selectedFile.id)
      toast.success(`File ${selectedFile?.name} deleted permanently!`, {
        duration: 3000,
      })
    } catch (error) {
      console.error(`Error while deleting folder`, error)
      toast.error('Failed to delete folder permanently. Please try again.', {
        duration: 3000,
      })
    } finally {
      // setActionsOpen(false)
      setConfirmDeleteDialog(false)
    }
  }

  return (
    <div className='w-full'>
  
      {/* Desktop Table */}
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Table>
          <TableHeader>
            <TableRow className='bg-gray-50'>
             {/* <TableHead className='w-12'>
                <Checkbox
                  checked={selectAll}
                  onCheckedChange={handleSelectAll}
                />
              </TableHead>*/}
              <TableHead className='font-medium text-gray-900'>Name</TableHead>
              <TableHead className='font-medium text-gray-900'>
                Updated On
              </TableHead>
              <TableHead className='font-medium text-gray-900'>
                File Size
              </TableHead>
              <TableHead className='font-medium text-gray-900'>
                Dimensions
              </TableHead>
              <TableHead className='w-16 font-medium text-gray-900'>
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {files?.length ? ( files.map((file, index) => (
              <FileRow
                key={file.id}
                file={file}
                index={index}
                selectedFiles={selectedFiles}
                handleSelectFile={handleSelectFile}
                handleFilePreview={handleFilePreview}
                setSelectedFile={setSelectedFile}
                setIsRenameOpen={setIsRenameOpen}
                handleDownloadFile={handleDownloadFile}
                deleteFile={deleteFile}
                isTrashView={isTrashEnabled}
                handleDelete={() => {
                  setSelectedFile(file)
                  setConfirmDeleteDialog(true)
                }}
                handleRestore={handleRestore}
                isLoadingRestore={loadingRestore}
              />
            ))
            ) : (
          <tr>
            <td colSpan={6} className="text-center py-8 text-gray-500">
              No files found
            </td>
          </tr>
        )}
            
          </TableBody>
        </Table>
      </div>

      {/* Mobile Cards */}
      <div className='space-y-3 md:hidden'>
        {files.map((file) => (
          <div key={file.id} className='rounded-lg border bg-white p-4'>
            <div className='flex items-start justify-between'>
              <div className='flex flex-1 items-center gap-3'>
                <Checkbox
                  checked={selectedFiles.includes(file.id)}
                  onCheckedChange={(checked) =>
                    handleSelectFile(file.id, checked as boolean)
                  }
                />
                <FileIcon type={file.type} thumbnail={file.thumbnail} />
                <div className='min-w-0 flex-1'>
                  <h3 className='truncate font-medium text-gray-900'>
                    {file.name}
                  </h3>
                  <div className='mt-1 text-sm text-gray-600'>
                    <div>{file.updatedOn}</div>
                    <div className='mt-1 flex items-center gap-4'>
                      <span>{file.size}</span>
                      {file.dimensions && <span>{file.dimensions}</span>}
                    </div>
                  </div>
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='sm' className='h-8 w-8 p-0'>
                    <MoreVertical className='h-4 w-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  <DropdownMenuItem>Download</DropdownMenuItem>
                  <DropdownMenuItem>Rename</DropdownMenuItem>
                  <DropdownMenuItem>Share</DropdownMenuItem>
                  <DropdownMenuItem className='text-red-600'>
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ))}
      </div>

      <FilePreviewModal
        file={previewFile as FileItem}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
      />
      {!!selectedFile && (
        <RenameDialog
          open={isRenameOpen}
          onOpenChange={setIsRenameOpen}
          currentFileName={selectedFile.name}
          onRename={handleRename}
          isLoading={isLoading}
        />
      )}
      {isTrashEnabled && (
        <DeleteConfirmDialog
          open={confirmDeleteDialog}
          onOpenChange={setConfirmDeleteDialog}
          itemName={selectedFile?.name}
          onConfirm={handleDeletePermanent}
          isLoading={loadingDelete}
        />
      )}
    </div>
  )
}

interface FileRowProps {
  file: FileItem
  index: number
  selectedFiles: string[]
  handleSelectFile: (id: string, checked: boolean) => void
  handleFilePreview: (file: FileItem) => void
  setSelectedFile: (file: FileItem) => void
  setIsRenameOpen: (open: boolean) => void
  handleDownloadFile: (id: string, name: string) => Promise<void>
  deleteFile: (id: string) => Promise<void>
  isTrashView?: boolean
  handleRestore?: (file: FileItem) => Promise<void>
  handleDelete?: () => void

  isLoadingRestore?: boolean
}

export function FileRow({
  file,
  index,
 // selectedFiles,
 // handleSelectFile,
  handleFilePreview,
  setSelectedFile,
  setIsRenameOpen,
  handleDownloadFile,
  deleteFile,
  isTrashView,
  handleRestore,
  isLoadingRestore,
  handleDelete,
}: FileRowProps) {
  const [actionsOpen, setActionsOpen] = useState(false)



  return (
    <TableRow className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
    {/*  <TableCell>
        <Checkbox
          checked={selectedFiles.includes(file.id)}
          onCheckedChange={(checked) =>
            handleSelectFile(file.id, checked as boolean)
          }
        />
      </TableCell>*/}
      <TableCell>
        <div className='flex items-center gap-3'>
          {/* Assuming FileIcon is typed properly elsewhere */}
          <FileIcon type={file.type} thumbnail={file.thumbnail} />
          <button
            onClick={() => handleFilePreview(file)}
            className='w-full truncate text-left font-medium text-gray-900 hover:text-blue-600'
          >
            {file.name}
          </button>
        </div>
      </TableCell>
      <TableCell className='text-gray-600'>{file.updatedOn}</TableCell>
      <TableCell className='text-gray-600'>{file.size}</TableCell>
      <TableCell className='text-gray-600'>{file.dimensions || '-'}</TableCell>
      <TableCell>
        <Popover open={actionsOpen} onOpenChange={setActionsOpen}>
          <PopoverTrigger asChild>
            <Button variant='ghost' size='sm' className='h-8 w-8 p-0'>
              <MoreVertical className='h-4 w-4' />
            </Button>
          </PopoverTrigger>

          <PopoverContent align='end' side='bottom' className='w-40 p-0'>
            {isTrashView ? (
              <>
                <button
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                  onClick={async () => {
                    await handleRestore?.(file).finally(() =>
                      setActionsOpen(false)
                    )
                  }}
                  disabled={isLoadingRestore}
                >
                  {isLoadingRestore ? (
                    <LoaderCircle className='h-4 w-4 animate-spin' />
                  ) : (
                    <RotateCcw className='h-4 w-4 rotate-18' />
                  )}
                  Restore
                </button>

                <button
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] text-red-400 hover:bg-gray-50'
                  onClick={() => handleDelete?.()}
                >
                  <Trash2 className='h-4 w-4' />
                  Delete
                </button>
              </>
            ) : (
              <>
                <button
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                  onClick={() => {
                    setSelectedFile(file)
                    setIsRenameOpen(true)
                  }}
                >
                  <PencilLine className='h-4 w-4' />
                  Rename
                </button>
                <button
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                  onClick={async () => {
                    setActionsOpen(false)
                    await handleDownloadFile(file.id, file.name)
                  }}
                >
                  <Download className='h-4 w-4' />
                  Download
                </button>
                <button
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                  onClick={async () => {
                    try {
                      await deleteFile(file.id)
                      toast.success('File moved to trash', { duration: 3000 })
                    } catch (err) {
                      console.error(err)
                      toast.error('Failed to move file to trash', {
                        duration: 3000,
                      })
                    } finally {
                      setActionsOpen(false)
                    }
                  }}
                >
                  <Trash2 className='h-4 w-4' />
                  Move to trash
                </button>
              </>
            )}
          </PopoverContent>
        </Popover>
      </TableCell>
    </TableRow>
  )
}

interface FileRowProps {
  file: FileItem
  index: number
  selectedFiles: string[]
  handleSelectFile: (id: string, checked: boolean) => void
  handleFilePreview: (file: FileItem) => void
  setSelectedFile: (file: FileItem) => void
  setIsRenameOpen: (open: boolean) => void
  handleDownloadFile: (id: string, name: string) => Promise<void>
  deleteFile: (id: string) => Promise<void>
}
