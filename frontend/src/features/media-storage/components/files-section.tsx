import { FileItem } from '../types'
import { FileCard } from './file-card'
import { FilesTable } from './files-table'

export const FilesSection = ({
  files,
  onFileSelect,
  viewMode = 'grid',
}: {
  files: FileItem[]
  onFileSelect?: (file: FileItem) => void
  viewMode?: 'grid' | 'list'
}) => {
  if (viewMode === 'list') {
    return <FilesTable files={files} />
  }

  return (
    <section>
      <h2 className='mb-4 text-lg font-semibold'>Files</h2>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
        {files.map((file) => (
          <FileCard key={file.id} file={file} onSelect={onFileSelect} />
        ))}
      </div>
    </section>
  )
}

export default FilesSection
