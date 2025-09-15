import { NoFilesIcon } from '@/components/icons/custom-icons'
import { FileItem } from '../types'
import { FileCard } from './file-card'
import { FilesTable } from './files-table'

export const FilesSection = ({
  files,
  onFileSelect,
  viewMode = 'grid',
  isTrashEnabled,
}: {
  files: FileItem[]
  onFileSelect?: (file: FileItem) => void
  viewMode?: 'grid' | 'list'
  isTrashEnabled?: boolean
}) => {
  if (viewMode === 'list') {
    return <FilesTable files={files} isTrashEnabled={isTrashEnabled} />
  }

  return (
    <section>
      <h2 className='mb-4 text-lg font-semibold'>Files</h2>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
        {files.map((file) => (
          <FileCard key={file.id} file={file} onSelect={onFileSelect} />
        ))}
      </div>

      {files.length === 0 && (
        <div className='flex w-full flex-col items-center justify-center'>
          <NoFilesIcon size={200} />
          <p className='text-center text-gray-500'>No files found.</p>
        </div>
      )}
    </section>
  )
}

export default FilesSection
