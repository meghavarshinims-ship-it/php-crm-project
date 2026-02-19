import { useState } from 'react'

import { Skeleton } from '@/components/ui/skeleton'
//import { NoFilesIcon } from '@/components/icons/custom-icons'
import { FilesSection, FoldersSection, MediaStorageHeader } from './components'
import { ConnectionView } from './components/connection-view'
import { MediaStorageControls } from './components/controls'
import { CreateFolderDialog } from './components/create-folder-dialog'
import { FilePreviewModal } from './components/file-preview'
import { StorageLoading } from './components/storage-loading'
import { useMediaStorage } from './context/media-storage-context'
import { getFileType } from './helper'
import { FileItem, STORAGE_PROVIDERS } from './types'
import Breadcrumbs from './components/breadcrumbs'


import { UploadProgressPanel } from './components/UploadProgressPanel'

interface MediaStorageCommonHeaderProps {
  storageDrive?: STORAGE_PROVIDERS | string;
  isLoading: boolean;
  handleChangeDrive: (provider: STORAGE_PROVIDERS) => void;
  searchQuery: string;
  onSearch: (query: string) => void;
  currentProvider?: STORAGE_PROVIDERS;
}

export const MediaStorageCommonHeader: React.FC<MediaStorageCommonHeaderProps> = ({
  storageDrive,
  isLoading,
  handleChangeDrive,
  searchQuery,
  onSearch,
  currentProvider,
}: MediaStorageCommonHeaderProps) => {
  return (
    <MediaStorageHeader
      storageDrive={storageDrive as string}
      isLoading={isLoading}
      handleChangeDrive={handleChangeDrive}
      searchQuery={searchQuery}
      onSearch={onSearch}
      currentProvider={currentProvider}
    />
  );
};

export const StorageLoadingSkeleton: React.FC<{ viewMode: 'grid' | 'list' }> = ({ viewMode }) => {
  return (
    <div>
      {/* Breadcrumbs Skeleton */}
      <div className='flex items-center space-x-2 mb-6'>
        <Skeleton className='h-4 w-16 rounded' />

        <Skeleton className='h-4 w-24 rounded' />
      </div>

      {/* Folders Section Title Skeleton */}
      <div className="mb-6">
        <Skeleton className='h-9 w-32 rounded mb-4' />
        {/* Folder Grid Skeleton */}
        <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4'>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="flex flex-col items-start w-full">
              {/* Folder Card Lookalike */}
              <div className='relative w-full h-36 rounded-xl border border-purple-100/50 bg-gradient-to-br from-purple-50/50 via-blue-50/30 to-indigo-50/40 flex items-center justify-center'>
                <Skeleton className='h-24 w-24 rounded bg-gray-200/50' />
              </div>
              {/* Folder Title Lookalike */}
              <div className="mt-3 pl-1 w-full">
                <Skeleton className='h-4 w-3/4 rounded' />
              </div>
            </div>
          ))}
        </div>
      </div>


      {/* Files Section Title Skeleton */}
      <div className="mb-4 flex items-center justify-between">
        <Skeleton className='h-9 w-20 rounded' />
        {/* Toggle View Skeleton */}
        <div className="flex gap-1">
          <Skeleton className='h-10 w-16 rounded-xl' />
          <Skeleton className='h-10 w-16 rounded-xl' />
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="w-full overflow-hidden rounded-xl border shadow-sm">
          <div className="grid grid-cols-12 gap-4 border-b bg-gray-50 p-4">
            <div className="col-span-6"><div className="h-4 w-24 animate-shimmer rounded-md" /></div>
            <div className="col-span-3"><div className="h-4 w-24 animate-shimmer rounded-md" /></div>
            <div className="col-span-2"><div className="h-4 w-24 animate-shimmer rounded-md" /></div>
            <div className="col-span-1"><div className="h-4 w-8 animate-shimmer rounded-md" /></div>
          </div>

          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-4 border-b p-4 items-center">
              <div className="col-span-6 flex items-center gap-3">
                <div className="h-10 w-10 rounded animate-shimmer" />
                <div className="h-4 w-48 animate-shimmer rounded-md" />
              </div>
              <div className="col-span-3">
                <div className="h-4 w-32 animate-shimmer rounded-md" />
              </div>
              <div className="col-span-2">
                <div className="h-4 w-16 animate-shimmer rounded-md" />
              </div>
              <div className="col-span-1">
                <div className="h-8 w-8 rounded-full animate-shimmer" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6'>
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className='overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-sm'>
              {/* Image/Preview Area */}
              <div className="relative aspect-video w-full">
                <Skeleton className='h-full w-full' />
              </div>
              {/* Details Area */}
              <div className='p-3.5 bg-gradient-to-br from-gray-50 to-blue-50/30'>
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-start gap-2">
                    <Skeleton className='h-4 w-3/4 rounded' />
                    <Skeleton className='h-5 w-12 rounded opacity-50 hidden xl:block' />
                  </div>
                  <Skeleton className='h-3 w-1/2 rounded opacity-70' />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function formatFileSize(size: number): string {
  if (!size) return "Unknown";

  if (size < 1024) return size + " B";           // bytes
  else if (size < 1024 * 1024) return (size / 1024).toFixed(2) + " KB"; // kilobytes
  else if (size < 1024 * 1024 * 1024) return (size / (1024 * 1024)).toFixed(2) + " MB"; // megabytes
  else return (size / (1024 * 1024 * 1024)).toFixed(2) + " GB"; // gigabytes
}
export default function MediaStorage() {
  const {
    search,
    onSearch,
    sortBy,
    handleSort,
    viewMode,
    handleChangeViewMode,
    driveStatus: { data: storage, isLoading },
    files,
    folders,
    isLoading: loadingCreation,
    isfolderLoading,
    updatingStorageProvider,
    targetProvider,
    isTrashEnabled,
    handleChangeDrive,
    handleCreateFolder,
    handleUploadFiles,

    allowedExtensions,
    progress,
    setUploadProgress,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useMediaStorage()
  const [createFolderOpen, setCreateFolderOpen] = useState(false)
  const [previewFile, setPreviewFile] = useState<FileItem | null>()



  if (storage?.provider === STORAGE_PROVIDERS.NONE) {
    return (<>
      <div className='min-h-screen bg-white px-4 py-2'>
        <div className='mx-auto space-y-6'>
          <MediaStorageCommonHeader
            storageDrive={storage?.provider}
            isLoading={!!(isLoading || updatingStorageProvider)}
            handleChangeDrive={handleChangeDrive}
            searchQuery={search}
            onSearch={onSearch}
            currentProvider={storage?.current_provider}
          />
          <ConnectionView />
        </div>
      </div>
    </>)
  }


  const folderInfo = folders.data?.folders?.map((folder) => ({
    id: String(folder.path ?? folder.id),
    name: folder.name ?? folder.title_of_assest ?? "Untitled",
    assetCount: folder?.files_count || 0,
  })) || []

  const fileItems = files.data?.pages.flatMap((page) => page.data)
    .map((file) => ({
      id: file.path ?? file.id,
      name: file.name,
      type: getFileType((file.mimetype as string) || ''),
      format: file.mimetype || 'unknown',
      size: formatFileSize(file.size ?? 0),
      thumbnail: file.thumbnailLink || '',
      updatedOn: file.timestamp ? new Date(file.timestamp).toLocaleDateString() : '-',
      url: file.webViewLink || '',
      timestamp: file.timestamp,
      fromType: file?.fromType || '',
    }))

  return (
    <div className='min-h-screen bg-gradient-to-br from-white via-blue-50/30 to-purple-50/20 px-3 md:px-4'>
      <div className='mx-auto space-y-6'>

        <MediaStorageCommonHeader
          storageDrive={storage?.provider}
          isLoading={!!(isLoading || updatingStorageProvider)}
          handleChangeDrive={handleChangeDrive}
          searchQuery={search}
          onSearch={onSearch}
          currentProvider={storage?.current_provider}
        />

        <MediaStorageControls
          onSort={handleSort}
          sortBy={sortBy}
          onAddFile={handleUploadFiles}
          onAddFolder={() => setCreateFolderOpen(true)}
          isLoading={loadingCreation}
          isfolderLoading={isfolderLoading}
          allowedExtensions={allowedExtensions}
          breadcrumbs={folders.data?.breadcrumbs ?? []}
        />

        <UploadProgressPanel progress={progress} onClose={() => setUploadProgress({})} />


        {(isLoading || files.isLoading) ? (
          <StorageLoadingSkeleton viewMode={viewMode} />
        ) : (
          <>
            <Breadcrumbs data={folders.data?.breadcrumbs} />

            {!isTrashEnabled && folderInfo.length > 0 && (
              <FoldersSection
                folders={folderInfo ?? []}
                isTrashEnabled={isTrashEnabled}
              />
            )}

            {updatingStorageProvider && <StorageLoading targetProvider={targetProvider} />}


            {/* Files Section */}
            <FilesSection
              // @ts-ignore
              files={fileItems ?? []}
              onFileSelect={setPreviewFile}
              viewMode={viewMode}
              isTrashEnabled={isTrashEnabled}
              onViewModeChange={handleChangeViewMode}
              onLoadMore={fetchNextPage}
              hasMore={hasNextPage}
              isLoadingMore={isFetchingNextPage}
            />






            <CreateFolderDialog
              open={createFolderOpen}
              onOpenChange={setCreateFolderOpen}
              onCreateFolder={handleCreateFolder}
              isLoading={isfolderLoading}
            />

            <FilePreviewModal
              isOpen={!!previewFile}
              onClose={() => setPreviewFile(null)}
              file={previewFile as FileItem}
              isTrashView={isTrashEnabled}
            />
          </>)}
      </div>
    </div>
  )
}
