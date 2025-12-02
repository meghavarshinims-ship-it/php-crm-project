import { NoFilesIcon } from '@/components/icons/custom-icons'
import { FileItem } from '../types'
import { FileCard } from './file-card'
import { FilesTable } from './files-table'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import clsx from 'clsx'
import { Grid3X3, List } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
export const FilesSection = ({
  files,
  onFileSelect,
  viewMode,
  isTrashEnabled,
  onViewModeChange,
}: {
  files: FileItem[]
  onFileSelect?: (file: FileItem) => void
  isTrashEnabled?: boolean
  viewMode: 'grid' | 'list'
  onViewModeChange: (mode: 'grid' | 'list') => void
}) => {


  const handleCopyLink = async (url:string) => {
    try {
      await navigator.clipboard.writeText(url as string)
      toast.success('Link copied to clipboard', { duration: 2000 })
    } catch (_) {
      toast.error('Failed to copy link', { duration: 2000 })
    }
  }




  return (
    <section>
      {/* Header with title left and toggle right */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold">
          {isTrashEnabled ? 'Trash' : 'Files'}
        </h2>

        <ToggleGroup
          type="single"
          value={viewMode}
          onValueChange={(value) =>
            value && onViewModeChange(value as 'grid' | 'list')
          }
          className="overflow-hidden rounded-2xl shadow-sm"
        >
          <ToggleGroupItem
            value="list"
            aria-label="List view"
            className={clsx('px-4 py-2 text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground transition', viewMode === 'list' && 'bg-primary')}
          >
            <List className="h-4 w-4" />
          </ToggleGroupItem>

          <ToggleGroupItem
            value="grid"
            aria-label="Grid view"
            className={clsx('px-4 py-2 text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground transition', viewMode === 'grid' && 'bg-primary')}
          >
            <Grid3X3 className="h-4 w-4" />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

   
      {
      files.length > 0 && (
      viewMode === 'list' ? (
        <FilesTable files={files} isTrashEnabled={isTrashEnabled}   onCopyLink={handleCopyLink} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {files.map((file) => (
            <FileCard key={file.id} file={file}
            onCopyLink={handleCopyLink}
            onSelect={onFileSelect} isTrashEnabled={isTrashEnabled} />
          ))}
        </div>
      ))}

      {/* EMPTY STATE */}
      {files.length === 0 && (
        <div className="flex w-full flex-col items-center justify-center mt-6">
          <NoFilesIcon size={200} />
          <p className="text-center text-gray-500">No files found.</p>
        </div>
      )}
    </section>
  )
}

export default FilesSection
