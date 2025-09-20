import { useState } from 'react'
import { Image, Play, Video } from 'lucide-react'
import { FileItem } from '../types'

export const FileCard = ({
  file,
  onSelect,
}: {
  file: FileItem
  onSelect?: (file: FileItem) => void
}) => {
  const [isError, setError] = useState(false)
  return (
    <div
      className='cursor-pointer overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md'
      onClick={() => onSelect?.(file)}
    >
      <div className='relative aspect-video'>
        {isError ? (
          <ErrorFallback type={file.type} />
        ) : (
          <img
            src={
              file.thumbnail ||
              'https://via.placeholder.com/400x200/e2e8f0/64748b?text=No+Image'
            }
            alt={file.name}
            onError={() => setError(true)}
            className='h-full w-full object-cover'
          />
        )}
        {!isError && file.type === 'Video' && (
          <div className='absolute inset-0 flex items-center justify-center'>
            <div className='rounded-full bg-black/50 p-2'>
              <Play className='h-6 w-6 text-white' />
            </div>
          </div>
        )}
      </div>
      <div className='p-3'>
        <div className='flex items-start justify-between'>
          <div className='min-w-0 flex-1'>
            <p className='truncate font-medium'>{file.name}</p>
            <p className='text-sm text-gray-500'>
              {file.format} • {file.size}
            </p>
          </div>
          <span className='ml-2 rounded-xl bg-gray-100 px-3 py-2 text-xs font-medium text-[#374151]'>
            {file.type}
          </span>
        </div>
      </div>
    </div>
  )
}

const ErrorFallback = ({
  type,
}: {
  type: 'Image' | 'Video' | 'Document' | 'Audio'
}) => {
  if (type === 'Image') {
    return <Image className='h-full w-full object-cover' color='grey' />
  }
  return (
    <div className='absolute inset-0 flex items-center justify-center'>
      <div className='rounded-full bg-black/50 p-2'>
        <Video className='h-10 w-10 text-white' />
      </div>
    </div>
  )
}
