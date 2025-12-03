import { format, isValid } from 'date-fns'
import {
  Calendar,
  Download,
  FileText,
  Link,
  Maximize2,
  X,
} from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog'
import { useDownloadFile } from '../hooks/useDownload'
//import useStorageParam from '../hooks/useStorageParam'
import { fileIcons } from '../types'
import { Video, File, FileAudio, Play, FileImage} from 'lucide-react'
import { useState } from 'react'
import { FileItem } from '../types'

interface FilePreviewModalProps {
  isOpen: boolean
  onClose: () => void
  file: FileItem | null
}

export function FilePreviewModal({
  isOpen,
  onClose,
  file,
}: FilePreviewModalProps) {
  if (!file) return null

  const [isError, setError] = useState(false)

  const { mutateAsync: downloadFile } = useDownloadFile()
  //const { storage } = useStorageParam()

  const handleDownload = () => {
    toast.success(`Downloading ${file.name}...`, { duration: 1000 })
    downloadFile({
      id: file.id,
      name: file.name,
    })
      .then(() => {
        toast.success(`File ${file.name} downloaded.`, { duration: 2000 })
      })
      .catch((_) => {
        toast.error(`Error while downloading a file ${file.name}`, {
          duration: 2000,
        })
      })
      .finally(() => {
        onClose()
      })
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(file.url as string)
      toast.success('Link copied to clipboard', { duration: 2000 })
    } catch (_) {
      toast.error('Failed to copy link', { duration: 2000 })
    }
  }


 /* const renderPreview = () => {
    if (!file) return null

    const type =
      storage === STORAGE_PROVIDERS.FILESENTRY
        ? (file?.mimetype as string) || ''
        : file.type.toLowerCase()

    if (type.startsWith('image')) {
      return (
        <img
          src={
            file.thumbnail ||
            '/placeholder.svg?height=400&width=600&query=file preview'
          }
          alt={file.name}
          className='h-auto max-h-96 w-full object-contain'
        />
      )
    }

    if (type.startsWith('video')) {
      return (
        <video
          controls
          src={file.thumbnail} // fallback to actual file url
          className='max-h-96 w-full rounded-lg bg-black'
        />
      )
    }

    if (type === 'application/pdf') {
      return (
        <iframe
          src={file.thumbnail}
          className='h-96 w-full rounded-lg bg-gray-50'
          title={file.name}
        />
      )
    }

    if (
      type.includes('word') ||
      type.includes('doc') ||
      type.includes('officedocument')
    ) {
      return (
        <div className='flex h-96 w-full flex-col items-center justify-center rounded-lg bg-gray-50'>
          <FileText className='h-12 w-12 text-gray-500' />
          <p className='mt-2 text-sm text-gray-600'>
            {file.name} (DOCX preview not supported)
          </p>
        </div>
      )
    }

    // Fallback for unknown formats
    return (
      <div className='flex h-96 w-full flex-col items-center justify-center rounded-lg bg-gray-50'>
        <FileIcon className='h-12 w-12 text-gray-500' />
        <p className='mt-2 text-sm text-gray-600'>{file.name}</p>
      </div>
    )
  }*/

    
      const previewFentryTypes = ['jpg', 'jpeg', 'png', 'gif']
      const previewGdriveTypes = ['jpg', 'jpeg', 'png', 'gif', 'csv', 'doc']
    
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
      } else if (file.fromType === 'GDRIVE') {
        if (previewGdriveTypes.includes(ext) && file.thumbnail) {
          imageSrc = file.thumbnail
          isValidImage = true
        }
      }


  const formattedDate = isValid(new Date(file.timestamp as string))
    ? format(new Date(file.timestamp as string), 'MMMM dd, yyyy, hh:mm a')
    : 'N/A'

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent hideClose className='w-full max-w-4xl gap-0 p-0'>
        {/* Header */}
        <DialogHeader className='flex flex-row items-center justify-between space-y-0 p-6 pb-4'>
          <h2 className='text-xl font-semibold text-gray-900'>{file.name}</h2>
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
       <div className='px-6 pb-4'>
  <div className='relative overflow-hidden rounded-lg bg-gray-50'>

    {isError ? (
      <ErrorFallback type={file.type} />
    ) : (

      isValidImage ? (
        // ✅ Normal images - full cover
        <img
          src={imageSrc}
          alt={file.name}
          onError={() => setError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        // ✅ Non-image previews - centered + padding
        <div className="h-40 w-40 p-2 flex items-center justify-center mx-auto">
          <img
            src={imageSrc}
            alt={file.name}
            onError={() => setError(true)}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )

    )}

    {/* Play icon for videos */}
    {!isError && file.type === 'Video' && (
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="rounded-full bg-[#F0F1FE] p-2">
          <Play className="h-6 w-6 text-white" />
        </div>
      </div>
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
            <div className='flex items-center gap-2'>
              <Maximize2 className='h-4 w-4' />
              <span>{file.dimensions || 'N/A'}</span>
            </div>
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
            Download
          </Button>
          <Button
            onClick={handleCopyLink}
            className='flex items-center gap-2 bg-blue-600 hover:bg-blue-700'
          >
            <Link className='h-4 w-4' />
            Copy Link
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
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <FileImage className="h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    case 'Video':
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <Video className="h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    case 'Document':
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <File className="h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    case 'Audio':
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-full p-2">
            <FileAudio className="h-20 w-20 text-[var(--crm-btn-color)] stroke-[1]" />
          </div>
        </div>
      )

    default:
      return null
  }
}