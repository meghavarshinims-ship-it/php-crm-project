import React, { useState, useCallback, useEffect } from 'react'
import { XCircle,FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from '@/lib/toast-utils'

 interface UploadedFile extends File {
  preview: string // Object URL for image preview
  id: string // Unique ID for keying and removal
}

interface FileUploadProps {
  files?: UploadedFile[]
  onChange?: (files: UploadedFile[]) => void
  category:string
  imgID:number
}

export const FileManager: React.FC<FileUploadProps> = ({
  files = [],
  onChange,
  category,
  imgID
}) => {



  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>(files)
  const [isDragOver, setIsDragOver] = useState(false)

  const handleFiles = useCallback(
    (filesList: FileList | null) => {
      if (!filesList) return


         const allowedTypes: Record<string, string[]> = {
      design_documents: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/zip',
      ],
      lot_images: ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'],
    }


         const newFiles: UploadedFile[] = Array.from(filesList)
      .filter((file) => {
        const allowed = allowedTypes[category] || []
        if (!allowed.includes(file.type)) {
           toast.success(`${file.name}" is not allowed`, { duration: 3000 });
          return false
        }
        return true
      })
      .map((file) =>
        Object.assign(file, {
          preview: URL.createObjectURL(file),
          id: `${file.name}-${file.lastModified}`,
        })
      )

    if (newFiles.length === 0) return

      const updatedFiles = [...uploadedFiles, ...newFiles]
      setUploadedFiles(updatedFiles)
      onChange?.(updatedFiles)
    },
    [uploadedFiles, onChange]
  )

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFiles(e.target.files)
      e.target.value = '' // Allow re-uploading same file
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
        if (file.id === id) URL.revokeObjectURL(file.preview)
        return file.id !== id
      })
      setUploadedFiles(filteredFiles)
      onChange?.(filteredFiles)
    },
    [uploadedFiles, onChange]
  )

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      uploadedFiles.forEach((file) => URL.revokeObjectURL(file.preview))
    }
  }, [uploadedFiles])

   useEffect(() => {
    setUploadedFiles([])
   
  }, [imgID,category])

  

  return (
    <div className='w-full'>
      {/* Upload area */}
      <div
        className={`relative flex cursor-pointer flex-col items-center justify-center rounded-sm border-2 p-[24px] transition-colors duration-200 ${
          isDragOver ? 'border-blue-600' : 'border-dashed border-blue-500/50'
        } hover:border-blue-500 hover:bg-blue-100/70`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          type='file'
          className='absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0'
          onChange={handleFileChange}
          multiple
          accept='image/*'
        />
        <div className='pointer-events-none flex items-center space-x-3'>
          <svg
            xmlns='http://www.w3.org/2000/svg'
            width='60'
            height='60'
            viewBox='0 0 60 60'
            fill='none'
          >
            <path
              d='M6.25 10C6.25 8.61929 7.36929 7.5 8.75 7.5H23.75L30 15H51.25C52.6307 15 53.75 16.1193 53.75 17.5V50C53.75 51.3807 52.6307 52.5 51.25 52.5H8.75C7.36929 52.5 6.25 51.3807 6.25 50V10Z'
              fill='#444CE7'
              stroke='#111322'
              stroke-width='1.25'
              stroke-linejoin='round'
            />
            <path
              d='M53.75 27.5H6.25'
              stroke='white'
              stroke-width='1.25'
              stroke-linejoin='round'
            />
            <path
              d='M6.25 20V35'
              stroke='white'
              stroke-width='1.25'
              stroke-linecap='round'
              stroke-linejoin='round'
            />
            <path
              d='M53.75 20V35'
              stroke='white'
              stroke-width='1.25'
              stroke-linecap='round'
              stroke-linejoin='round'
            />
            <path
              d='M42.2701 31.7874C42.2701 37.7954 37.3826 42.6832 31.3753 42.6832C25.3679 42.6832 20.4805 37.7954 20.4805 31.7874C20.4805 25.7804 25.3679 20.8926 31.3753 20.8926C37.3826 20.8926 42.2701 25.7804 42.2701 31.7874Z'
              fill='white'
            />
            <path
              d='M34.8871 31.9215C34.6599 32.114 34.3815 32.2078 34.1057 32.2078C33.7603 32.2078 33.4171 32.0615 33.1769 31.7765L32.5889 31.0794V35.6433C32.5889 36.3132 32.0454 36.8567 31.3755 36.8567C30.7056 36.8567 30.1621 36.3132 30.1621 35.6433V31.0794L29.574 31.7765C29.1411 32.2887 28.3761 32.3541 27.8638 31.9215C27.3519 31.4896 27.2862 30.7242 27.7182 30.212L30.12 27.3646C30.4332 26.9942 30.8901 26.7812 31.3755 26.7812C31.8608 26.7812 32.3178 26.9942 32.6309 27.3646L35.0328 30.212C35.4647 30.7242 35.399 31.4896 34.8871 31.9215Z'
              fill='#373DC0'
            />
            <path
              d='M34.8866 31.9215C34.6594 32.114 34.381 32.2078 34.1052 32.2078C33.7598 32.2078 33.4166 32.0615 33.1765 31.7765L32.5884 31.0794V35.6433C32.5884 36.3132 32.0449 36.8567 31.375 36.8567V26.7812C31.8604 26.7812 32.3173 26.9942 32.6304 27.3646L35.0323 30.212C35.4643 30.7242 35.3985 31.4896 34.8866 31.9215Z'
              fill='#444CE7'
            />
          </svg>
        </div>
        <span className='text-sm font-semibold text-[#111322]'>
          Drag your file(s) to start uploading
        </span>
        <div className='my-[8px] flex w-sm items-center'>
          <hr className='flex-1 border-t border-gray-300' />
          <span className='px-3 text-sm font-semibold text-gray-500'>OR</span>
          <hr className='flex-1 border-t border-gray-300' />
        </div>

        <Button className='mb-[8px] border border-[#E9EAEB] bg-transparent text-sm text-[#111322] shadow-sm'>
          Browse files
        </Button>
        <span className='text-[#444CE7]'>
       {category ==='design_documents' ? 'Only support  pdf, doc files' : 'Only support  jpg, png, webp files'}   
        </span>
      </div>

      {/* Uploaded files */}
      {uploadedFiles.length > 0 && (
        <div className='mt-4'>
          <h3 className='mb-2 text-sm font-semibold'>Uploaded Images:</h3>
          <div className='flex flex-wrap gap-4'>
            {uploadedFiles.map((file) => { 
               const isImage = category !=='design_documents';
              return (
              <div
                key={file.id}
                className='group relative h-[100px] w-[100px] overflow-hidden rounded-lg border shadow-sm'
              >
               {isImage ? <img
                  src={file.preview}
                  alt={file.name}
                  className='h-[75px] w-full object-cover'
                /> : <FileText className='text-gray-500 h-[75px] w-full object-cover' />
 }
                <div className='truncate p-1 text-xs text-gray-700'>
                  {file.name}
                </div>
                <Button
                  variant='destructive'
                  size='icon'
                  className='absolute top-[5px] right-[5px] flex h-6 w-6 items-center justify-center p-0 opacity-0 transition-opacity group-hover:opacity-100'
                  onClick={() => handleRemoveFile(file.id)}
                >
                  <XCircle className='h-4 w-4' />
                </Button>
              </div>
            ) } )}
          </div>
        </div>
      )}
    </div>
  )
}
