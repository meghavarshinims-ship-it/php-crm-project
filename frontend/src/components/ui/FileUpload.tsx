// components/ui/FileUpload.tsx
'use client'

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { XCircle, FileText, Image, FileIcon, RotateCcw, RotateCw, Crop } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import ReactCrop, { type Crop as CropType, centerCrop, makeAspectCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import { useTranslation } from 'react-i18next'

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
  accept?: string
  allowNonImages?: boolean
  onError?: (message: string) => void
}

interface ImageEditorState {
  crop: CropType
  rotation: number
  scale: number
}

type CropData = {
  unit: '%' | 'px';
  width: number;
  height: number;
  x: number;
  y: number;
};

const defaultCrop: CropData = {
  unit: '%',
  width: 90,
  height: 90,
  x: 0,
  y: 0,
};


export const FileUpload: React.FC<FileUploadProps> = ({
  files = [],
  onChange,
  hideUploadedHeader = false,
  multiple = true,
  maxFiles = 10,
  accept = 'image/*',
  allowNonImages = false,
  onError
}) => {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>(files)
  const [isDragOver, setIsDragOver] = useState(false)
  const [editingFile, setEditingFile] = useState<UploadedFile | null>(null)
  const [editorState, setEditorState] = useState<ImageEditorState>({
    crop: defaultCrop,
    rotation: 0,
    scale: 1
  })
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { t } = useTranslation()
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
//, onClick?: () => void


  const getFilePreview = (file: File) => {
    if (file.type.startsWith('image/')) {
      return (
        <div 
          className="cursor-pointer h-20 w-full"
        >
          <img
            src={URL.createObjectURL(file)}
            alt={file.name}
            className='h-full w-full object-cover'
          />
        </div>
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

  // Image editing functions
  const handleEditImage = (file: UploadedFile) => {
    if (!file.type.startsWith('image/')) return
    
    setEditingFile(file)
    setEditorState({
      crop: defaultCrop,
      rotation: 0,
      scale: 1
    })
  }

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: width, naturalHeight: height } = e.currentTarget
    setOriginalImage(e.currentTarget)
    
    const crop = centerCrop(
      makeAspectCrop(
        {
          unit: '%',
          width: 90,
        },
        1,
        width,
        height
      ),
      width,
      height
    )
    
    setEditorState(prev => ({ ...prev, crop }))
  }

  const applyChanges = () => {
    if (!originalImage || !canvasRef.current || !editingFile) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { crop, rotation, scale } = editorState

    // Calculate pixel values from percentage
    const cropX = (crop.x * originalImage.naturalWidth) / 100
    const cropY = (crop.y * originalImage.naturalHeight) / 100
    const cropWidth = (crop.width * originalImage.naturalWidth) / 100
    const cropHeight = (crop.height * originalImage.naturalHeight) / 100

    // Set canvas size to crop dimensions
    canvas.width = cropWidth * scale
    canvas.height = cropHeight * scale

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Translate to center for rotation
    ctx.translate(canvas.width / 2, canvas.height / 2)
    ctx.rotate((rotation * Math.PI) / 180)
    ctx.translate(-canvas.width / 2, -canvas.height / 2)

    // Draw the cropped and scaled image
    ctx.drawImage(
      originalImage,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      0,
      0,
      canvas.width,
      canvas.height
    )

    // Convert canvas to blob and update the file
    canvas.toBlob((blob) => {
      if (!blob || !editingFile) return

      const editedFile = new File([blob], editingFile.name, {
        type: editingFile.type,
        lastModified: Date.now(),
      }) as UploadedFile

      // Create preview URL
      const previewUrl = URL.createObjectURL(blob)

      // Update the file in the uploadedFiles array
      const updatedFiles = uploadedFiles.map(file =>
        file.id === editingFile.id
          ? Object.assign(editedFile, {
              preview: previewUrl,
              id: editingFile.id,
            })
          : file
      )

      setUploadedFiles(updatedFiles)
      onChange?.(updatedFiles)
      
      // Revoke old preview URL
      URL.revokeObjectURL(editingFile.preview)
      
      setEditingFile(null)
      setEditorState({
        crop: defaultCrop,
        rotation: 0,
        scale: 1
      })
    }, editingFile.type)
  }

  const rotateLeft = () => {
    setEditorState(prev => ({
      ...prev,
      rotation: (prev.rotation - 90) % 360
    }))
  }

  const rotateRight = () => {
    setEditorState(prev => ({
      ...prev,
      rotation: (prev.rotation + 90) % 360
    }))
  }

  const handleScaleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditorState(prev => ({
      ...prev,
      scale: parseFloat(e.target.value)
    }))
  }

  const resetEditor = () => {
    setEditorState({
      crop: defaultCrop,
      rotation: 0,
      scale: 1
    })
  }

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
        : t('upload.file_upload.drag_drop_title')
    } else {
      return allowNonImages
        ? 'Click to upload or drag & drop a file'
        : t('upload.file_upload.drag_drop_title')
    }
  }

  const getAcceptedTypesText = () => {
    if (allowNonImages) {
      return 'All file types allowed'
    } else {
      return t('whatsapp_business.only_image_files_allowed')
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
              {/* <span className='text-blue-600'>Click </span> to  */}
              {getUploadText()}
            </span>
          </div>
          <span className='text-xs text-gray-500'>
            {getAcceptedTypesText()}
          </span>
        </div>
      </div>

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
                <div className='absolute top-1 right-1 flex space-x-1'>
                  {file.type.startsWith('image/') && (
                    <Button
                      variant='secondary'
                      size='icon'
                      className='flex h-6 w-6 items-center justify-center p-0 opacity-0 transition-opacity group-hover:opacity-100'
                      onClick={() => handleEditImage(file)}
                    >
                      <Crop className='h-3 w-3' />
                    </Button>
                  )}
                  <Button
                    variant='destructive'
                    size='icon'
                    className='flex h-6 w-6 items-center justify-center p-0 opacity-0 transition-opacity group-hover:opacity-100'
                    onClick={() => handleRemoveFile(file.id)}
                  >
                    <XCircle className='h-4 w-4' />
                  </Button>
                </div>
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
                <div className='absolute top-1 right-1 flex space-x-1'>
                  {file.type.startsWith('image/') && (
                    <Button
                      variant='secondary'
                      size='icon'
                      className='flex h-6 w-6 items-center justify-center p-0 opacity-0 transition-opacity group-hover:opacity-100'
                      onClick={() => handleEditImage(file)}
                    >
                      <Crop className='h-3 w-3' />
                    </Button>
                  )}
                  <Button
                    variant='destructive'
                    size='icon'
                    className='flex h-6 w-6 items-center justify-center p-0 opacity-0 transition-opacity group-hover:opacity-100'
                    onClick={() => handleRemoveFile(file.id)}
                  >
                    <XCircle className='h-4 w-4' />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Image Editor Dialog */}
      <Dialog open={!!editingFile} onOpenChange={() => setEditingFile(null)}>
        <DialogContent className='max-w-4xl'>
          <DialogHeader>
            <DialogTitle>Edit Image</DialogTitle>
            <DialogDescription>
              Crop, rotate, and scale your image.
            </DialogDescription>
          </DialogHeader>
          
          <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
            <div className='lg:col-span-2'>
              {editingFile && (
                <ReactCrop
                  crop={editorState.crop}
                  onChange={(_, percentCrop) => setEditorState(prev => ({ ...prev, crop: percentCrop }))}
                  aspect={1}
                  minWidth={100}
                  minHeight={100}
                >
                  <img
                    ref={imageRef}
                    src={editingFile.preview}
                    alt='Edit'
                    onLoad={handleImageLoad}
                    style={{
                      transform: `rotate(${editorState.rotation}deg) scale(${editorState.scale})`,
                      maxHeight: '400px'
                    }}
                  />
                </ReactCrop>
              )}
            </div>
            
            <div className='space-y-6'>
              <div className='space-y-4'>
                <div className='flex items-center justify-between'>
                  <span className='text-sm font-medium'>Rotation</span>
                  <div className='flex space-x-2'>
                    <Button variant='outline' size='icon' onClick={rotateLeft}>
                      <RotateCcw className='h-4 w-4' />
                    </Button>
                    <Button variant='outline' size='icon' onClick={rotateRight}>
                      <RotateCw className='h-4 w-4' />
                    </Button>
                  </div>
                </div>
                
                <div className='space-y-2'>
                  <div className='flex items-center justify-between'>
                    <span className='text-sm font-medium'>Scale</span>
                    <span className='text-sm text-gray-500'>{editorState.scale.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="3"
                    step="0.1"
                    value={editorState.scale}
                    onChange={handleScaleChange}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>0.1x</span>
                    <span>1x</span>
                    <span>3x</span>
                     <span>5x</span>
                  </div>
                </div>
                
                <Button variant='outline' onClick={resetEditor} className='w-full'>
                  Reset All
                </Button>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant='outline' onClick={() => setEditingFile(null)}>
              Cancel
            </Button>
            <Button onClick={applyChanges}>
              Apply Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hidden canvas for image processing */}
      <canvas ref={canvasRef} className='hidden' />
    </div>
  )
}