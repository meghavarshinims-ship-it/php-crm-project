import { NoFilesIcon } from '@/components/icons/custom-icons'
import { FileItem } from '../types'
import { FileCard } from './file-card'
import { FilesTable } from './files-table'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import clsx from 'clsx'
import { Grid3X3, List } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { useRef, useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { useTranslation } from "react-i18next"


function useInView(options?: IntersectionObserverInit) {
  const [inView, setInView] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const optionsRef = useRef(options)

  useEffect(() => {
    optionsRef.current = options
  }, [options])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting)
    }, optionsRef.current)

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => {
      if (ref.current) {
        observer.unobserve(ref.current)
      }
    }
  }, []) // Empty dependency array to run once (or when ref changes, but ref is stable)

  return { ref, inView }
}

export const FilesSection = ({
  files,
  onFileSelect,
  viewMode,
  isTrashEnabled,
  onViewModeChange,
  onLoadMore,
  hasMore,
  isLoadingMore,
}: {
  files: FileItem[]
  onFileSelect?: (file: FileItem) => void
  isTrashEnabled?: boolean
  viewMode: 'grid' | 'list'
  onViewModeChange: (mode: 'grid' | 'list') => void
  onLoadMore: () => void
  hasMore: boolean
  isLoadingMore: boolean
}) => {
  const { ref, inView } = useInView({ threshold: 0.1 })

  useEffect(() => {
    if (inView && hasMore && !isLoadingMore) {
      onLoadMore()
    }
  }, [inView, hasMore, isLoadingMore, onLoadMore])


  const handleCopyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url as string)
      toast.success(t("assets.link_copied"), { duration: 2000 })
    } catch (_) {
      toast.error('Failed to copy link', { duration: 2000 })
    }
  }


  const { t } = useTranslation();


  return (
    <section>
      {/* Header with title left and toggle right */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-800">
          {isTrashEnabled ? t("common.trash") : t("assets.files")}
        </h2>

        <ToggleGroup
          type="single"
          value={viewMode}
          onValueChange={(value) =>
            value && onViewModeChange(value as 'grid' | 'list')
          }
          className="overflow-hidden rounded-xl shadow-md border border-gray-200"
        >
          <ToggleGroupItem
            value="list"
            aria-label="List view"
            className={clsx('px-4 py-2.5 text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground transition-all duration-200', viewMode === 'list' && 'bg-primary')}
          >
            <List className="h-4 w-4" />
          </ToggleGroupItem>

          <ToggleGroupItem
            value="grid"
            aria-label="Grid view"
            className={clsx('px-4 py-2.5 text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground transition-all duration-200', viewMode === 'grid' && 'bg-primary')}
          >
            <Grid3X3 className="h-4 w-4" />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>


      {viewMode === 'list' ? (
        <FilesTable files={files} isTrashEnabled={isTrashEnabled} onCopyLink={handleCopyLink} />
      ) : files.length === 0 ? (
        <div className='flex w-full flex-col items-center justify-center mt-6'>
          <NoFilesIcon size={130} />
          <p className='text-center text-gray-500'>
            {t('assets.no_files_found')}
          </p>
        </div>
      ) : (
        <div className='grid gap-4 grid-cols-1 grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-7'>
          {files.map((file) => (
            <FileCard
              key={file.id}
              file={file}
              onCopyLink={handleCopyLink}
              onSelect={onFileSelect}
              isTrashEnabled={isTrashEnabled}
            />
          ))}
        </div>
      )}

      {/* Infinite Scroll Trigger */}
      {(hasMore || isLoadingMore) && (
        <div ref={ref} className="flex justify-center p-4 w-full">
          {isLoadingMore && <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
        </div>
      )}
    </section>
  )
}

export default FilesSection
