import { useState } from 'react'
import { Video, File, FileAudio, Play, FileImage, MoreVertical, PencilLine, Trash2, RotateCcw, Copy, Download } from 'lucide-react'
import { FileItem, fileIcons } from '../types'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useMediaStorage } from '../context/media-storage-context'
import { useDeleteFile } from '../hooks/useDeleteFile'
import { useRestoreFile } from '../hooks/useRestoreFile'
import { toast } from '@/lib/toast-utils'
import { LoaderCircle } from 'lucide-react'
import { useDeletePermanent } from '../hooks/useDeletePermanent'
import { useRenameFile } from '../hooks/useRenameFile'
import { RenameDialog } from './rename-dialog'
import { DeleteConfirmDialog } from './delete-confirm-dialog'
import { useTranslation } from "react-i18next";
import { handleApiError } from '@/lib/api'


export const FileCard = ({
  file,
  onSelect,
  isTrashEnabled,
  onCopyLink
}: {
  file: FileItem
  onSelect?: (file: FileItem) => void
  isTrashEnabled?: boolean
  onCopyLink?: (file: string) => void
}) => {
  const [actionsOpen, setActionsOpen] = useState(false)
  const [isError, setError] = useState(false)
  const [isLoading, setLoading] = useState(false)
  const [isRenameOpen, setIsRenameOpen] = useState(false)

  const { handleDownloadFile, storageProvider } = useMediaStorage()
  const { mutateAsync: deleteFile } = useDeleteFile('file')
  const [confirmDeleteDialog, setConfirmDeleteDialog] = useState(false)

  const { mutateAsync: restore, isPending: loadingRestore } = useRestoreFile()
  const { mutateAsync: deletePermanent, isPending: loadingDelete } =
    useDeletePermanent()
  const { mutateAsync: rename } = useRenameFile()

  const previewFentryTypes = ['jpg', 'jpeg', 'png', 'gif']
  const previewGdriveTypes = ['jpg', 'jpeg', 'png', 'gif', 'csv', 'doc']
  const previewDropboxTypes = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'tiff']

  const ext = file.format?.toLowerCase() || ''

  // Default → icon or placeholder
  let imageSrc =
    fileIcons[ext] ||
    'https://via.placeholder.com/400x200/e2e8f0/64748b?text=No+Image'

  let isValidImage = false
  if (file.fromType === 'FENTRY') {
    if (previewFentryTypes.includes(ext) && file.url) {
      imageSrc = file.url
      isValidImage = true
    }
  } else if (file.fromType?.toUpperCase() === 'GDRIVE' || file.fromType?.toUpperCase() === 'GOOGLE_DRIVE') {
    if ((previewGdriveTypes.includes(ext) || file.type === 'Image') && file.thumbnail) {
      imageSrc = file.thumbnail
      isValidImage = true
    }
  } else if (file.fromType?.toUpperCase() === 'DROPBOX') {
    if ((previewDropboxTypes.includes(ext) || file.type === 'Image') && file.thumbnail) {
      imageSrc = file.thumbnail
      isValidImage = true
    }
  }


  const handleRename = async (newName: string) => {
    try {
      setLoading(true)
      await rename({ id: file.id, name: newName })
      setIsRenameOpen(false)
      toast.success(t('common.file_renamed_succesfully'), { duration: 3000 })
    } catch (error) {
      toast.error(handleApiError(error), {
        duration: 3000,
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setLoading(true)
    try {
      await deleteFile(file.id)
      toast.success(t('common.file_move_to_trash'), { duration: 3000 })
    } catch (error) {
      toast.error(handleApiError(error), { duration: 3000 })
    } finally {
      setActionsOpen(false)
      setLoading(false)
    }
  }

  const handleRestore = async () => {
    try {
      await restore(file.id)
      toast.success(t('common.file_restore_success'), { duration: 3000 })
    } catch (error) {
      toast.error(handleApiError(error), { duration: 3000 })
    } finally {
      setActionsOpen(false)
    }
  }


  const handleDeletePermanent = async () => {
    try {
      await deletePermanent(file.id)
      toast.success(`${t('common.file')} ${file?.name} ${t('common.deleted_permenently')}`, {
        duration: 3000,
      })
    } catch (_) {
      toast.error(t('common.failed_to_delete_folder_permenant'), {
        duration: 3000,
      })
    } finally {
      setActionsOpen(false)
    }
  }

  const { t } = useTranslation();


  return (
    <div
      className="cursor-pointer overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-sm hover:shadow-xl hover:scale-[1.02] transition-all duration-300 ease-out relative group"
      onClick={() => {
        if (ext !== 'unknown' && ext !== 'vnd.google-apps.folder') {
          onSelect?.(file)
        }
      }}
    >
      <div>
        <div className="relative aspect-video flex items-center justify-center h-[100px] w-full">
          {isError ? (
            <ErrorFallback type={file.type} />
          ) : (
            <img
              src={imageSrc}
              alt={file.name}
              referrerPolicy="no-referrer"
              onError={() => setError(true)}
              className={`${isValidImage ? 'h-full w-full object-cover' : 'w-[54px] h-[48px] object-contain'
                }`}
            />
          )}
          {!isError && file.type === 'Video' && (
            <div className="absolute inset-0 flex items-center justify-center hidden">
              <div className="rounded-full bg-[#F0F1FE] p-2">
                <Play className="h-6 w-6 text-white" />
              </div>
            </div>
          )}
        </div>
        <div className="p-3.5 bg-gradient-to-br from-gray-50 to-blue-50/30">
          <div className="flex flex-col xl:flex-row items-start justify-between w-full">
            <div className="min-w-0 flex-1 w-full">
              <p className="truncate text-[14px] lg:text-[15px] xl:text-[15px] 2xl:text-[16px] font-medium text-gray-700">
                {file.name}
              </p>
              <p className="text-xs xl:text-xs 2xl:text-sm text-gray-500 truncate">
                {file.format} • {file.size}
              </p>
            </div>
            <span className="ml-2 rounded-xl bg-white/80 backdrop-blur-sm px-2.5 py-1.5 text-[10px] 2xl:text-xs font-medium text-[#374151] shadow-sm hidden">
              {ext !== 'unknown' && ext !== 'vnd.google-apps.folder' ? t(`common.fileTypes.${file.type}`) : t('common.folder')}
            </span>
          </div>
        </div>
      </div>

      {/* Dot Menu */}
      <div className="absolute top-2 right-2 bg-white rounded-md">
        <Popover open={actionsOpen} onOpenChange={setActionsOpen}>
          <PopoverTrigger asChild>
            <button
              className="rounded p-1 hover:bg-gray-100"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </PopoverTrigger>

          <PopoverContent
            className="w-40 p-1"
            align="end"
            onClick={(e) => e.stopPropagation()}
          >
            {!isTrashEnabled ? (
              <>
                <button
                  onClick={() => {

                    setIsRenameOpen(true)
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[#252525] hover:bg-gray-100">
                  <PencilLine className="h-4 w-4" />{t("assets.rename")}
                </button>
                <button
                  onClick={() => {
                    onCopyLink?.(file.url ?? '')
                    setActionsOpen(false)
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#252525] hover:bg-gray-100"
                >
                  <Copy className="h-4 w-4" />
                  {t("assets.copy_url")}
                </button>
                <button
                  onClick={async () => {
                    setActionsOpen(false)
                    await handleDownloadFile(file.id, file.name)
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#252525] hover:bg-gray-100"
                >
                  <Download className="h-4 w-4" />
                  {t("assets.download")}
                </button>
                <button
                  onClick={handleDelete}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[#252525] hover:bg-gray-100"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  {t("assets.move_to_trash")}
                </button>
              </>
            ) : (
              <>
                <button
                  className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#252525] hover:bg-gray-100'
                  onClick={async () => {
                    await handleRestore?.().finally(() =>
                      setActionsOpen(false)
                    )
                  }}
                  disabled={loadingRestore}
                >
                  {loadingRestore ? (
                    <LoaderCircle className='h-4 w-4 animate-spin' />
                  ) : (
                    <RotateCcw className='h-4 w-4 rotate-18' />
                  )}
                  {t("assets.restore")}
                </button>

                {storageProvider?.provider !== 'DROPBOX' && (
                  <button
                    className='flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-[#252525] text-red-400 hover:bg-gray-100'
                    onClick={() => {
                      setConfirmDeleteDialog(true)
                    }}
                    disabled={loadingDelete}
                  >
                    {loadingDelete ? (
                      <LoaderCircle className='h-4 w-4 animate-spin' />
                    ) : (
                      <Trash2 className='h-4 w-4' />
                    )}

                    {t("assets.delete")}
                  </button>
                )}
              </>
            )}
          </PopoverContent>
        </Popover>
      </div>


      <RenameDialog
        open={isRenameOpen}
        onOpenChange={setIsRenameOpen}
        currentFileName={file.name}
        onRename={handleRename}
        isLoading={isLoading}
      />
      {isTrashEnabled && (
        <DeleteConfirmDialog
          open={confirmDeleteDialog}
          onOpenChange={setConfirmDeleteDialog}
          itemName={file?.name}
          onConfirm={handleDeletePermanent}
          isLoading={loadingDelete}
        />
      )}

    </div>
  )
}

const ErrorFallback = ({
  type,
}: {
  type: 'Image' | 'Video' | 'Document' | 'Audio'
}) => {
  switch (type) {
    case 'Image':
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <FileImage className="w-[54px] h-[48px] text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    case 'Video':
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <Video className="w-[54px] h-[48px] text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    case 'Document':
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <File className="w-[54px] h-[48px] text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    case 'Audio':
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <FileAudio className="w-[54px] h-[48px] text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    default:
      return null
  }
}