'use client'

import { useState } from 'react'
import {
  Copy,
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
import { isValid } from 'date-fns'
import { formatDate } from '@/lib/utils'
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
import { FileItem, fileIcons } from '../types'
import { DeleteConfirmDialog } from './delete-confirm-dialog'
import { FilePreviewModal } from './file-preview'
import { RenameDialog } from './rename-dialog'
import { useTranslation } from "react-i18next";
import { handleApiError } from '@/lib/api'

type Props = {
  files: FileItem[]
  isTrashEnabled?: boolean
  onCopyLink: (file: string) => void;
}

const FileIcon = ({
  type,
  thumbnail,
  format,
  fromType,
  url,
}: {
  type: string
  thumbnail?: string
  format?: string
  fromType?: "FENTRY" | "GDRIVE" | "DROPBOX" | null
  url?: string
}) => {
  const [isError, setIsError] = useState(false)

  const onError = () => {
    setIsError(true)
  }

  const previewFentryTypes = ["jpg", "jpeg", "png", "gif"]
  const previewGdriveTypes = ["jpg", "jpeg", "png", "gif", "csv", "doc"]
  const previewDropboxTypes = ["jpg", "jpeg", "png", "gif", "bmp", "tiff"]

  const ext = format?.toLowerCase() || "";
  let imageSrc =
    fileIcons[ext] ||
    "https://via.placeholder.com/400x200/e2e8f0/64748b?text=No+Image"

  let isValidImage = false

  // FENTRY
  if (fromType === "FENTRY") {
    if (previewFentryTypes.includes(ext!) && url) {
      imageSrc = url
      isValidImage = true
    }
  }

  // GDRIVE
  else if (fromType?.toUpperCase() === "GDRIVE" || fromType?.toUpperCase() === "GOOGLE_DRIVE") {
    if ((previewGdriveTypes.includes(ext!) || type === 'Image') && thumbnail) {
      imageSrc = thumbnail
      isValidImage = true
    }
  }

  // DROPBOX
  else if (fromType?.toUpperCase() === "DROPBOX") {
    if ((previewDropboxTypes.includes(ext!) || type === 'Image') && thumbnail) {
      imageSrc = thumbnail
      isValidImage = true
    }
  }

  if (isError) {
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
  if (thumbnail || !isValidImage) {
    return (
      <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-100'>
          <img
            src={imageSrc}
            alt="File preview"
            referrerPolicy="no-referrer"
            onError={onError}
            className={`${
              isValidImage
                ? "h-10 w-10 rounded object-cover"
                : "h-8 w-8 rounded object-cover"
            }`}
          />
      </div>
      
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

export function FilesTable({ files, isTrashEnabled,onCopyLink }: Props) {
  const { handleDownloadFile, storageProvider } = useMediaStorage()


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
      toast.success(t('common.file_renamed_succesfully'), { duration: 3000 })
    } catch (error) {
      toast.error(handleApiError(error), {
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
      toast.success(t('common.file_restore_success'), {duration:3000})
    } catch (error) {
      toast.error(handleApiError(error), {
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
      toast.success(`${t('common.file')} ${selectedFile?.name} ${t('common.deleted_permenently')}`, {
        duration: 3000,
      })
    } catch (error) {
      toast.error(handleApiError(error), { duration: 3000 })
    } finally {
      // setActionsOpen(false)
      setConfirmDeleteDialog(false)
    }
  }
    const { t } = useTranslation();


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
              <TableHead className='font-medium text-gray-900'>{t("assets.name")}</TableHead>
              <TableHead className='font-medium text-gray-900'>
              {t("assets.updated_on")}
              </TableHead>
              <TableHead className='font-medium text-gray-900'>
              {t("assets.file_size")}
              </TableHead>
             {/* <TableHead className='font-medium text-gray-900'>
                Dimensions
              </TableHead>*/}
              <TableHead className='w-16 font-medium text-gray-900'>
                  {t("assets.action")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {files.length > 0 ? (
              files.map((file, index) => (
                <FileRow
                  key={file.id}
                  file={file}
                  index={index}
                  onCopyLink={onCopyLink}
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
                  isDropbox={storageProvider?.provider === 'DROPBOX'}
                />
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className='py-8 text-center text-gray-500'>
                  {t('assets.no_files_found')}
                </TableCell>
              </TableRow>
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
                <FileIcon
                  type={file.type}
                  thumbnail={file.thumbnail}
                  format={file.format}
                  fromType={file.fromType as any}
                  url={file.url}
                />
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
                  <DropdownMenuItem> {t("assets.download")}</DropdownMenuItem>
                  <DropdownMenuItem> {t("assets.rename")}</DropdownMenuItem>
                  <DropdownMenuItem> {t("assets.share")}</DropdownMenuItem>
                  <DropdownMenuItem className='text-red-600'>
                  {t("assets.delete")}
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
        isTrashView={isTrashEnabled}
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
      onCopyLink: (file: string) => void;
  isLoadingRestore?: boolean
  isDropbox?: boolean
}

export function FileRow({
  file,
  index,
  onCopyLink,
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
  isDropbox,
}: FileRowProps) {
  const [actionsOpen, setActionsOpen] = useState(false)

  const [isLoading, setLoading] = useState(false)
    const { t } = useTranslation();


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
          {/* <FileIcon type={file.type} thumbnail={file.thumbnail} /> */}
          <FileIcon
            type={file.type}
            thumbnail={file.thumbnail}
            format={file.format}
            fromType={file.fromType as any}
            url={file.url}
          />
            <button
                onClick={() => {
                  if (file.format?.toLowerCase() !== 'unknown' && file.format?.toLowerCase() !== 'vnd.google-apps.folder') {
                  handleFilePreview(file)
                  }
                }}
              className='w-full truncate text-left font-medium text-gray-900 hover:text-blue-600'
            >
            {file.name}
          </button>
        </div>
      </TableCell>
      <TableCell className='text-gray-600'>
        {( () => {
             const dateObj = file.timestamp ? new Date(file.timestamp) : null;
             const isDateValid = dateObj && isValid(dateObj) && dateObj.getFullYear() > 1970;
             return isDateValid ? formatDate(file.timestamp) : 'N/A';
        })()}
      </TableCell>
      <TableCell className='text-gray-600'>{file.size}</TableCell>
      {/*<TableCell className='text-gray-600'>{file.dimensions || '-'}</TableCell>*/}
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
                    {t("assets.restore")}
                </button>

                {!isDropbox && (
                <button
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] text-red-400 hover:bg-gray-50'
                  onClick={() => handleDelete?.()}
                >
                  <Trash2 className='h-4 w-4' />
                  {t("assets.delete")}
                </button>
                )}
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
                     {t("assets.rename")}
                </button>
                <button
                  onClick={() => onCopyLink(file.url ?? '')}
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                >
                  <Copy className='h-4 w-4' />
                     {t("assets.copy_url")}
                </button>
                <button
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                  onClick={async () => {
                    setActionsOpen(false)
                    await handleDownloadFile(file.id, file.name)
                  }}
                >
                  <Download className='h-4 w-4' />
                  {t("assets.download")}
                </button>
                <button
                  disabled={isLoading}
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#64748B] hover:bg-gray-50'
                  onClick={async () => {
                    try {
                      setLoading(true)
                      await deleteFile(file.id)
                      toast.success(t('common.file_move_to_trash'), { duration: 3000 })
                    } catch (_) {
                      toast.error(t('common.failed_to_move_trash'), {
                        duration: 3000,
                      })
                    } finally {
                      setActionsOpen(false)
                       setLoading(false)
                    }
                  }}
                >
                  {isLoading ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  {t("assets.move_to_trash")}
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
