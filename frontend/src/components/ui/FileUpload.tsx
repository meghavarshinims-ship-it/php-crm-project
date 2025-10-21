// components/ui/FileUpload.tsx
'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { XCircle, FileText, Image, FileIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

// components/ui/FileUpload.tsx

// components/ui/FileUpload.tsx

export interface UploadedFile extends File {
  preview: string
  id: string
}

interface FileUploadProps {
  files?: UploadedFile[]
  onChange?: (files: UploadedFile[]) => void
  hideUploadedHeader?: boolean
  multiple?: boolean
  maxFiles?: number
  accept?: string // New prop to control accepted file types
  allowNonImages?: boolean // New prop to allow non-image files
    onError?: (message: string) => void
}

export const FileUpload: React.FC<FileUploadProps> = ({
  files = [],
  onChange,
  hideUploadedHeader = false,
  multiple = true,
  maxFiles = 10,
  accept = 'image/*', // Default to images only
  allowNonImages = false, // Default to false for backward compatibility
  onError
}) => {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>(files)
  const [isDragOver, setIsDragOver] = useState(false)
  //const [error, setError] = useState<string>('')

  // Determine the actual accept value based on allowNonImages
  const actualAccept = allowNonImages ? '*' : accept

  useEffect(() => {
    setUploadedFiles(files)
  }, [files])

  const validateFiles = (filesList: FileList): boolean => {
    if (!multiple && filesList.length > 1) {
        onError?.('Only one file is allowed in edit mode')
      return false
    }

    if (uploadedFiles.length + filesList.length > maxFiles) {
        onError?.(`Maximum ${maxFiles} files allowed`)
      return false
    }

    // File type validation if not allowing non-images
    if (!allowNonImages) {
      for (let i = 0; i < filesList.length; i++) {
        const file = filesList[i]
        if (!file.type.startsWith('image/')) {
            onError?.('Only image files are allowed')
          return false
        }
      }
    }

      onError?.('')
    return true
  }

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) {
      return <Image className='h-4 w-4' />
    } else if (file.type.includes('pdf')) {
      return <FileText className='h-4 w-4' />
    } else if (file.type.includes('word') || file.type.includes('document')) {
      return <FileText className='h-4 w-4' />
    } else if (
      file.type.includes('excel') ||
      file.type.includes('spreadsheet')
    ) {
      return <FileText className='h-4 w-4' />
    } else {
      return <FileIcon className='h-4 w-4' />
    }
  }

  const getFilePreview = (file: File) => {
    if (file.type.startsWith('image/')) {
      return (
        <img
          src={URL.createObjectURL(file)}
          alt={file.name}
          className='h-20 w-full object-cover'
        />
      )
    } else {
      return (
        <div className='flex h-20 w-full items-center justify-center bg-gray-100'>
          <div className='text-center'>
            {getFileIcon(file)}
            <div className='mt-1 text-xs text-gray-600'>
              {file.type.split('/')[1] || 'file'}
            </div>
          </div>
        </div>
      )
    }
  }

  const handleFiles = useCallback(
    (filesList: FileList | null) => {
      if (!filesList) return

      if (!validateFiles(filesList)) {
        return
      }

      const newFiles: UploadedFile[] = Array.from(filesList).map((file) =>
        Object.assign(file, {
          preview: file.type.startsWith('image/')
            ? URL.createObjectURL(file)
            : '',
          id: `${file.name}-${file.lastModified}-${Date.now()}`,
        })
      )

      const updatedFiles = multiple
        ? [...uploadedFiles, ...newFiles]
        : [...newFiles]

      setUploadedFiles(updatedFiles)
      onChange?.(updatedFiles)
    },
    [uploadedFiles, onChange, multiple, maxFiles, allowNonImages]
  )

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFiles(e.target.files)
      e.target.value = ''
    },
    [handleFiles]
  )

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      setIsDragOver(false)
      handleFiles(e.dataTransfer.files)
    },
    [handleFiles]
  )

  const handleRemoveFile = useCallback(
    (id: string) => {
      const filteredFiles = uploadedFiles.filter((file) => {
        if (file.id === id && file.preview) {
          URL.revokeObjectURL(file.preview)
        }
        return file.id !== id
      })
      setUploadedFiles(filteredFiles)
      onChange?.(filteredFiles)
        onError?.('')
    },
    [uploadedFiles, onChange]
  )

  useEffect(() => {
    return () => {
      uploadedFiles.forEach((file) => {
        if (file.preview) {
          URL.revokeObjectURL(file.preview)
        }
      })
    }
  }, [uploadedFiles])

  const getUploadText = () => {
    if (multiple) {
      return allowNonImages
        ? 'Click to upload or drag & drop files'
        : 'Click to upload or drag & drop images'
    } else {
      return allowNonImages
        ? 'Click to upload or drag & drop a file'
        : 'Click to upload or drag & drop an image'
    }
  }

  const getAcceptedTypesText = () => {
    if (allowNonImages) {
      return 'All file types allowed'
    } else {
      return 'Only image files allowed'
    }
  }

  return (
    <div className='w-full max-w-md'>
      {/* Upload area */}
      <div
        className={`relative flex cursor-pointer flex-col items-center justify-center rounded-sm border-2 p-4 transition-colors duration-200 ${
          isDragOver
            ? 'border-blue-600 bg-blue-100/70'
            : 'border-dashed border-blue-500/50 bg-blue-50/50'
        } hover:border-blue-500 hover:bg-blue-100/70`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          type='file'
          className='absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0'
          onChange={handleFileChange}
          multiple={multiple}
          accept={actualAccept}
        />
        <div className='pointer-events-none flex flex-col items-center space-y-2'>
          <div className='flex items-center space-x-3'>
            <svg
              xmlns='http://www.w3.org/2000/svg'
              width='24'
              height='24'
              viewBox='0 0 24 24'
              fill='none'
            >
              <path
                d='M2.5 4C2.5 3.44771 2.94771 3 3.5 3H9.5L12 6H20.5C21.0523 6 21.5 6.4477 21.5 7V20C21.5 20.5523 21.0523 21 20.5 21H3.5C2.94771 21 2.5 20.5523 2.5 20V4Z'
                fill='#444CE7'
                stroke='#111322'
                strokeWidth='1.25'
                strokeLinejoin='round'
              />
              <path
                d='M21.5 11H2.5'
                stroke='white'
                strokeWidth='1.25'
                strokeLinejoin='round'
              />
              <path
                d='M2.5 8V14'
                stroke='white'
                strokeWidth='1.25'
                strokeLinecap='round'
                strokeLinejoin='round'
              />
              <path
                d='M21.5 8V14'
                stroke='white'
                strokeWidth='1.25'
                strokeLinecap='round'
                strokeLinejoin='round'
              />
              <path
                d='M16.9073 12.7144C16.9073 15.1176 14.9523 17.0727 12.5493 17.0727C10.1464 17.0727 8.19141 15.1176 8.19141 12.7144C8.19141 10.3116 10.1464 8.35645 12.5493 8.35645C14.9523 8.35645 16.9073 10.3116 16.9073 12.7144Z'
                fill='white'
              />
              <path
                d='M13.9545 12.768C13.8636 12.845 13.7522 12.8825 13.6419 12.8825C13.5037 12.8825 13.3665 12.824 13.2704 12.71L13.0352 12.4312V14.2567C13.0352 14.5247 12.8178 14.7421 12.5498 14.7421C12.2818 14.7421 12.0644 14.5247 12.0644 14.2567V12.4312L11.8292 12.71C11.656 12.9149 11.35 12.9411 11.1451 12.768C10.9404 12.5952 10.9141 12.2891 11.0869 12.0842L12.0476 10.9452C12.1729 10.7971 12.3557 10.7119 12.5498 10.7119C12.7439 10.7119 12.9267 10.7971 13.052 10.9452L14.0127 12.0842C14.1855 12.2891 14.1592 12.5952 13.9545 12.768Z'
                fill='#373DC0'
              />
              <path
                d='M13.9545 12.768C13.8636 12.845 13.7522 12.8825 13.6419 12.8825C13.5037 12.8825 13.3665 12.824 13.2704 12.71L13.0352 12.4312V14.2567C13.0352 14.5247 12.8178 14.7421 12.5498 14.7421V10.7119C12.744 10.7119 12.9267 10.7971 13.052 10.9452L14.0127 12.0842C14.1855 12.2891 14.1592 12.5952 13.9545 12.768Z'
                fill='#444CE7'
              />
            </svg>
            <span className='text-sm font-semibold text-gray-700'>
              <span className='text-blue-600'>Click </span> to {getUploadText()}
            </span>
          </div>
          <span className='text-xs text-gray-500'>
            {getAcceptedTypesText()}
          </span>
        </div>
      </div>

      {/* Error message */}
      {/* error && <p className='mt-2 text-sm text-red-500'>{error}</p> */}

      {/* Uploaded files */}
      {uploadedFiles.length > 0 && !hideUploadedHeader && (
        <div className='mt-4'>
          <h3 className='mb-2 text-sm font-semibold'>
            {multiple ? 'Uploaded Files:' : 'Uploaded File:'}
          </h3>
          <div className='grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4'>
            {uploadedFiles.map((file) => (
              <div
                key={file.id}
                className='group relative overflow-hidden rounded-lg border shadow-sm'
              >
                {getFilePreview(file)}
                <div className='truncate p-1 text-xs text-gray-700'>
                  {file.name}
                </div>
                <Button
                  variant='destructive'
                  size='icon'
                  className='absolute top-1 right-1 flex h-6 w-6 items-center justify-center p-0 opacity-0 transition-opacity group-hover:opacity-100'
                  onClick={() => handleRemoveFile(file.id)}
                >
                  <XCircle className='h-4 w-4' />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Show files without header in edit mode */}
      {uploadedFiles.length > 0 && hideUploadedHeader && (
        <div className='mt-4'>
          <div className='grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4'>
            {uploadedFiles.map((file) => (
              <div
                key={file.id}
                className='group relative overflow-hidden rounded-lg border shadow-sm'
              >
                {getFilePreview(file)}
                <div className='truncate p-1 text-xs text-gray-700'>
                  {file.name}
                </div>
                <Button
                  variant='destructive'
                  size='icon'
                  className='absolute top-1 right-1 flex h-6 w-6 items-center justify-center p-0 opacity-0 transition-opacity group-hover:opacity-100'
                  onClick={() => handleRemoveFile(file.id)}
                >
                  <XCircle className='h-4 w-4' />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
