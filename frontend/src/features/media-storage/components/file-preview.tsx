import { isValid } from 'date-fns'
import { formatDate } from '@/lib/utils'
import {
  Calendar,
  Download,
  FileText,
  Link,
  ExternalLink,
  X,
} from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog'
import { useDownloadFile } from '../hooks/useDownload'
//import useStorageParam from '../hooks/useStorageParam'
import { fileIcons } from '../types'
import { Video, File, FileAudio, FileImage } from 'lucide-react'
import { useState } from 'react'
import { FileItem } from '../types'
import { useTranslation } from "react-i18next";

interface FilePreviewModalProps {
  isOpen: boolean
  onClose: () => void
  file: FileItem | null
  isTrashView?: boolean
}

export function FilePreviewModal({
  isOpen,
  onClose,
  file,
  isTrashView,
}: FilePreviewModalProps) {
  const [isError, setError] = useState(false)
  const { mutateAsync: downloadFile } = useDownloadFile()
  const { t } = useTranslation();

  if (!file) return null

  const handleDownload = () => {
    downloadFile({
      id: file.id,
      name: file.name,
    })
      .finally(() => {
        onClose()
      })
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(file.url as string)
      toast.success(t("assets.link_copied"), { duration: 2000 })
    } catch (_) {
      toast.error(t('common.failed_to_copy_link'), { duration: 2000 })
    }
  }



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


  const dateObj = file.timestamp ? new Date(file.timestamp) : null;
  const isDateValid = dateObj && isValid(dateObj) && dateObj.getFullYear() > 1970;

  const formattedDate = isDateValid
    ? formatDate(file.timestamp as string)
    : 'N/A'

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent hideClose className='w-full max-w-4xl gap-0 p-0 max-h-[calc(100vh-100px)] overflow-hidden'>
        {/* Header */}
        <DialogHeader className='flex flex-row items-center justify-between space-y-0 p-6 pb-4 overflow-hidden'>
          <div className='flex items-center min-w-0 text-xl font-semibold text-gray-900'>
            <span className="truncate">
              {file.name.lastIndexOf('.') !== -1 ? file.name.substring(0, file.name.lastIndexOf('.')) : file.name}
            </span>
            <span className="whitespace-nowrap">
              {file.name.lastIndexOf('.') !== -1 ? file.name.substring(file.name.lastIndexOf('.')) : ''}
            </span>
          </div>
          <Button
            variant='ghost'
            size='sm'
            onClick={onClose}
            className='h-8 w-8 rounded-full border p-0 hover:bg-gray-100'
          >
            <X className='h-5 w-5' />
          </Button>
        </DialogHeader>

        {/* Preview */}
        <div className='px-3 sm:px-6 pb-4 h-full overflow-hidden'>
          <div className='relative overflow-hidden rounded-lg bg-gray-50 h-full'>

            {isError ? (
              <div className="h-full w-full object-cover"><ErrorFallback type={file.type} /></div>
            ) : (

              isValidImage ? (

                <img
                  src={imageSrc}
                  alt={file.name}
                  referrerPolicy="no-referrer"
                  onError={() => setError(true)}
                  className="h-full w-auto m-auto object-cover"
                />
              ) : (

                <div className="h-50 w-50 p-2 flex items-center justify-center mx-auto">
                  <img
                    src={imageSrc}
                    alt={file.name}
                    referrerPolicy="no-referrer"
                    onError={() => setError(true)}
                    className="w-30 object-cover"
                  />
                </div>
              )

            )}


          </div>
        </div>


        {/* File Info */}
        <div className='px-6 pb-4'>
          <div className='flex items-center justify-between text-sm text-gray-600'>
            <div className='flex items-center gap-2'>
              <Calendar className='h-4 w-4' />
              <span>{formattedDate}</span>
            </div>
            {/*<div className='flex items-center gap-2'>
              <Maximize2 className='h-4 w-4' />
              <span>{file.dimensions || 'N/A'}</span>
            </div>*/}
            <div className='flex items-center gap-2'>
              <FileText className='h-4 w-4' />
              <span>{file.size}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className='flex items-center justify-end gap-3 p-6 pt-0'>
          <Button
            variant='outline'
            onClick={handleDownload}
            className='flex items-center gap-2 bg-transparent'
          >
            <Download className='h-4 w-4' />
            {t('common.download')}
          </Button>

          {(file.fromType === 'GOOGLE_DRIVE' || (file.fromType === 'DROPBOX' && !isTrashView)) && (file.url) && (
            <Button
              variant='outline'
              onClick={() => window.open(file.url, '_blank')}
              className='flex items-center gap-2 bg-transparent'
            >
              <ExternalLink className='h-4 w-4' />
              {t('email_template.preview')}
            </Button>
          )}
          <Button
            onClick={handleCopyLink}
            className='flex items-center gap-2 bg-blue-600 hover:bg-blue-700'
          >
            <Link className='h-4 w-4' />
            {t('common.copy_link')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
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
        <div className=" inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <FileImage className="h-40 w-40 text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    case 'Video':
      return (
        <div className=" inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <Video className="h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    case 'Document':
      return (
        <div className=" inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <File className="h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    case 'Audio':
      return (
        <div className=" inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <FileAudio className="h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    default:
      return null
  }
}