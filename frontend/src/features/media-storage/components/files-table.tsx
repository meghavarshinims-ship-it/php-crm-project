'use client'

import { useState } from 'react'
import { on } from 'events'
import { MoreVertical, FileVideo, FileImage, File } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FileItem } from '../types'
import { FilePreviewModal } from './file-preview'

type Props = {
  files: FileItem[]
}

const FileIcon = ({
  type,
  thumbnail,
}: {
  type: string
  thumbnail?: string
}) => {
  const [isError, setIsError] = useState(false)

  const onError = () => {
    setIsError(true)
  }

  if (isError || !thumbnail) {
    switch (type) {
      case 'Video':
        return (
          <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-800'>
            <FileVideo className='h-5 w-5 text-white' />
          </div>
        )
      case 'Image':
        return (
          <div className='flex h-10 w-10 items-center justify-center rounded bg-blue-100'>
            <FileImage className='h-5 w-5 text-blue-600' />
          </div>
        )
      default:
        return (
          <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-100'>
            <File className='h-5 w-5 text-gray-600' />
          </div>
        )
    }
  }
  if (thumbnail) {
    return (
      <img
        src={thumbnail || '/placeholder.svg'}
        alt='File thumbnail'
        className='h-10 w-10 rounded object-cover'
        onError={onError}
      />
    )
  }

  switch (type) {
    case 'video':
      return (
        <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-800'>
          <FileVideo className='h-5 w-5 text-white' />
        </div>
      )
    case 'image':
      return (
        <div className='flex h-10 w-10 items-center justify-center rounded bg-blue-100'>
          <FileImage className='h-5 w-5 text-blue-600' />
        </div>
      )
    default:
      return (
        <div className='flex h-10 w-10 items-center justify-center rounded bg-gray-100'>
          <File className='h-5 w-5 text-gray-600' />
        </div>
      )
  }
}

export function FilesTable({ files }: Props) {
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [selectAll, setSelectAll] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null)

  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked)
    if (checked) {
      setSelectedFiles(files.map((file) => file.id))
    } else {
      setSelectedFiles([])
    }
  }

  const handleSelectFile = (fileId: string, checked: boolean) => {
    if (checked) {
      setSelectedFiles((prev) => [...prev, fileId])
    } else {
      setSelectedFiles((prev) => prev.filter((id) => id !== fileId))
      setSelectAll(false)
    }
  }

  const handleFilePreview = (file: FileItem) => {
    setPreviewFile(file)
    setIsPreviewOpen(true)
  }

  return (
    <div className='w-full'>
      <div className='mb-6'>
        <h1 className='text-2xl font-semibold text-gray-900'>Files</h1>
      </div>

      {/* Desktop Table */}
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Table>
          <TableHeader>
            <TableRow className='bg-gray-50'>
              <TableHead className='w-12'>
                <Checkbox
                  checked={selectAll}
                  onCheckedChange={handleSelectAll}
                />
              </TableHead>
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
            {files.map((file, index) => (
              <TableRow
                key={file.id}
                className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}
              >
                <TableCell>
                  <Checkbox
                    checked={selectedFiles.includes(file.id)}
                    onCheckedChange={(checked) =>
                      handleSelectFile(file.id, checked as boolean)
                    }
                  />
                </TableCell>
                <TableCell>
                  <div className='flex items-center gap-3'>
                    <FileIcon type={file.type} thumbnail={file.thumbnail} />
                    <button
                      onClick={() => handleFilePreview(file)}
                      className='w-full truncate text-left font-medium text-gray-900 hover:text-blue-600'
                    >
                      {file.name}
                    </button>
                  </div>
                </TableCell>
                <TableCell className='text-gray-600'>
                  {file.updatedOn}
                </TableCell>
                <TableCell className='text-gray-600'>{file.size}</TableCell>
                <TableCell className='text-gray-600'>
                  {file.dimensions || '-'}
                </TableCell>
                <TableCell>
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
                </TableCell>
              </TableRow>
            ))}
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
    </div>
  )
}
