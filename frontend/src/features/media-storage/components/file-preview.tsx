'use client'

import { X, Calendar, Maximize2, FileText, Download, Link } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog'
import { FileItem } from '../types'

interface FilePreviewModalProps {
  isOpen: boolean
  onClose: () => void
  file: FileItem
}

export function FilePreviewModal({
  isOpen,
  onClose,
  file,
}: FilePreviewModalProps) {
  if (!file) return null

  const handleDownload = () => {
    // Implement download logic here
    console.log('Downloading file:', file.name)
  }

  const handleCopyLink = () => {
    // Implement copy link logic here
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent hideClose className='w-full max-w-4xl gap-0 p-0'>
        {/* Header */}
        <DialogHeader className='"[&>button]:hidden" flex flex-row items-center justify-between space-y-0 p-6 pb-4'>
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

        {/* Image Preview */}
        <div className='px-6 pb-4'>
          <div className='relative overflow-hidden rounded-lg bg-gray-50'>
            <img
              src={
                file.thumbnail ||
                '/placeholder.svg?height=400&width=600&query=file preview'
              }
              alt={file.name}
              className='h-auto max-h-96 w-full object-contain'
            />
          </div>
        </div>

        {/* File Info */}
        <div className='px-6 pb-4'>
          <div className='flex items-center justify-between text-sm text-gray-600'>
            <div className='flex items-center gap-2'>
              <Calendar className='h-4 w-4' />
              <span>Aug 15, 2025 1:42 pm</span>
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

        {/* Action Buttons */}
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
