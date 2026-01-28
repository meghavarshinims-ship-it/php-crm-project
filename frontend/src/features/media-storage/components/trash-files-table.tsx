import { useState } from 'react'
import {
  FileText,
  ImageIcon,
  Folder,
  File,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useTrashFiles } from '../hooks/useTrashList'
import { TrashFilesResponse } from '../types'
import { useTranslation } from "react-i18next";

interface TrashFilesTableProps {
  data?: TrashFilesResponse
  onRestore?: (fileId: string) => void
  onPermanentDelete?: (fileId: string) => void
}

const { t } = useTranslation();

const getFileIcon = (mimetype: string) => {
  if (mimetype === 'application/vnd.google-apps.folder') {
    return <Folder className='h-4 w-4 text-blue-500' />
  }
  if (mimetype.startsWith('image/')) {
    return <ImageIcon className='h-4 w-4 text-green-500' />
  }
  if (mimetype.startsWith('text/')) {
    return <FileText className='h-4 w-4 text-gray-500' />
  }
  return <File className='h-4 w-4 text-gray-500' />
}

const formatFileSize = (size: string | null) => {
  if (!size || size === 'null') return '-'
  const bytes = Number.parseInt(size)
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getFileType = (mimetype: string) => {
  if (mimetype === 'application/vnd.google-apps.folder') return 'Folder'
  if (mimetype.startsWith('image/')) return 'Image'
  if (mimetype.startsWith('text/')) return 'Text'
  return 'File'
}

export function TrashFilesTable({
  data,
  onRestore,
  onPermanentDelete,
}: TrashFilesTableProps) {
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set())

  const handleRestore = (fileId: string) => {
    console.log('[v0] Restoring file:', fileId)
    onRestore?.(fileId)
  }

  const handlePermanentDelete = (fileId: string) => {
    console.log('[v0] Permanently deleting file:', fileId)
    onPermanentDelete?.(fileId)
  }

  const sortedData =
    data?.data?.sort((a, b) => {
      const isFolderA = a.mimetype === 'application/vnd.google-apps.folder'
      const isFolderB = b.mimetype === 'application/vnd.google-apps.folder'

      // Folders always come first
      if (isFolderA && !isFolderB) return -1
      if (!isFolderA && isFolderB) return 1

      // If both are same type → sort by name (or modifiedTime)
      return a.name.localeCompare(b.name)
    }) ?? []

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <div>
          <h2 className='text-2xl font-semibold'>{t('common.trash')}</h2>
          <p className='text-muted-foreground'>{data?.total} {t('common.items_in_trash')}</p>
        </div>
        <div className='flex gap-2'>
          <Button variant='outline' size='sm'>
            <RotateCcw className='mr-2 h-4 w-4' />
            {t('common.restore_selected')}
          </Button>
          <Button variant='destructive' size='sm'>
            <Trash2 className='mr-2 h-4 w-4' />
            {t('common.delete_forever')}
          </Button>
        </div>
      </div>

      <div className='rounded-lg border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className='w-12'>
                <input
                  type='checkbox'
                  className='rounded border-gray-300'
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedFiles(new Set(data?.data?.map((f) => f.id)))
                    } else {
                      setSelectedFiles(new Set())
                    }
                  }}
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Modified</TableHead>
              <TableHead className='w-32'>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedData.map((file) => (
              <TableRow key={file.id}>
                <TableCell>
                  <input
                    type='checkbox'
                    className='rounded border-gray-300'
                    checked={selectedFiles.has(file.id)}
                    onChange={(e) => {
                      const newSelected = new Set(selectedFiles)
                      if (e.target.checked) {
                        newSelected.add(file.id)
                      } else {
                        newSelected.delete(file.id)
                      }
                      setSelectedFiles(newSelected)
                    }}
                  />
                </TableCell>
                <TableCell>
                  <div className='flex items-center gap-2'>
                    {getFileIcon(file.mimetype)}
                    <span className='font-medium'>{file.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant='secondary' className='text-xs'>
                    {getFileType(file.mimetype)}
                  </Badge>
                </TableCell>
                <TableCell className='text-muted-foreground'>
                  {formatFileSize(file.size)}
                </TableCell>
                <TableCell className='text-muted-foreground'>
                  {formatDate(file.modifiedTime)}
                </TableCell>
                <TableCell>
                  <div className='flex gap-1'>
                    <Button
                      variant='ghost'
                      size='sm'
                      onClick={() => handleRestore(file.id)}
                    >
                      <RotateCcw className='h-3 w-3' />
                    </Button>
                    <Button
                      variant='ghost'
                      size='sm'
                      onClick={() => handlePermanentDelete(file.id)}
                    >
                      <Trash2 className='h-3 w-3' />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

type TrashListModalProps = {
  isOpen: boolean
  onClose: () => void
  onRestore?: (fileId: string) => void
  onPermanentDelete?: (fileId: string) => void
}

export function TrashListModal({ isOpen, onClose }: TrashListModalProps) {
  const { data } = useTrashFiles()

  const flattenedData: TrashFilesResponse | undefined = data
    ? {
        data: data.pages.flatMap((page) => page.data),
        total: data.pages[0]?.total ?? 0,
        nextPageToken: data.pages[data.pages.length - 1]?.nextPageToken ?? null,
      }
    : undefined

  const onRestore = () => {}
  const onPermanentDelete = () => {}

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className='flex h-[90vh] w-[95vw] max-w-6xl flex-col'>
        <DialogHeader>
          <DialogTitle>Trash</DialogTitle>
        </DialogHeader>

        <TrashFilesTable
          data={flattenedData}
          onRestore={onRestore}
          onPermanentDelete={onPermanentDelete}
        />
      </DialogContent>
    </Dialog>
  )
}
