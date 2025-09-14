import { useState } from 'react'
import { useRouter, useSearch } from '@tanstack/react-router'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { NoFilesIcon } from '@/components/icons/custom-icons'
import { FilesSection, FoldersSection, MediaStorageHeader } from './components'
import { ConnectionView } from './components/connection-view'
import { MediaStorageControls } from './components/controls'
import { CreateFolderDialog } from './components/create-folder-dialog'
import { FilePreviewModal } from './components/file-preview'
import { StorageLoading } from './components/storage-loading'
import { TokenPagination } from './components/token-pagination'
import { useMediaStorage } from './context/media-storage-context'
import { getFileType } from './helper'
import { FileItem, STORAGE_PROVIDERS } from './types'

export default function MediaStorage() {
  const router = useRouter()
  const {
    search,
    onSearch,
    sortBy,
    handleSort,
    viewMode,
    handleChangeViewMode,
    driveStatus: { data: storage, isLoading, ...storageStatus },
    files,
    isLoading: loadingCreation,
    updatingStorageProvider,
    isTrashEnabled,
    handleChangeDrive,
    handleCreateFolder,
    handleUploadFiles,
  } = useMediaStorage()
  const [createFolderOpen, setCreateFolderOpen] = useState(false)
  const [previewFile, setPreviewFile] = useState<FileItem | null>()
  const { prevPageToken } = useSearch({
    from: '/$identifier/_authenticated/media-storage/',
  })

  if (isLoading || files.isLoading) {
    return (
      <div>
        {/* Search & Sort */}
        <div className='flex items-center justify-between space-x-4'>
          <Skeleton className='h-10 w-1/2 rounded' />
          <Skeleton className='h-10 w-48 rounded' />
        </div>

        {/* Tabs Skeleton */}
        <div className='mt-4 flex space-x-4'>
          <Skeleton className='h-10 w-24 rounded' />
          <Skeleton className='h-10 w-24 rounded' />
        </div>

        {/* Action Buttons Skeleton */}
        <div className='my-4 flex items-center space-x-2'>
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className='h-10 w-28 rounded' />
          ))}
        </div>

        {/* Folder Grid Skeleton */}
        <div className='my-6 grid grid-cols-4 gap-4'>
          {Array.from({ length: 5 }).map((_, idx) => (
            <Card key={idx} className='p-4'>
              <CardContent className='flex flex-col items-center space-y-2'>
                <Skeleton className='h-12 w-12 rounded bg-gray-300' />
                <Skeleton className='h-4 w-24 rounded' />
                <Skeleton className='h-3 w-16 rounded' />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Files Grid Skeleton */}
        <div className='my-6 grid grid-cols-2 gap-4'>
          {Array.from({ length: 2 }).map((_, idx) => (
            <Card key={idx}>
              <Skeleton className='h-48 w-full rounded-t' />
              <CardFooter className='flex flex-col space-y-2 p-4'>
                <Skeleton className='h-4 w-32 rounded' />
                <Skeleton className='h-3 w-24 rounded' />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (storageStatus.isError) {
    return (
      <div className='flex h-full w-full items-center justify-center'>
        <p className='text-center text-gray-500'>
          Failed to load storage drives. Please try again later.
        </p>
      </div>
    )
  }

  if (storage?.provider === STORAGE_PROVIDERS.NONE) {
    return <ConnectionView />
  }

  if (!Array.isArray(files.data?.data)) {
    return (
      <div className='flex-col items-center justify-center'>
        <NoFilesIcon width={300} />
        <p className='text-center text-gray-500'>No files found.</p>
      </div>
    )
  }

  if (files.isError) {
    return (
      <div className='flex h-full w-full items-center justify-center'>
        <p className='text-center text-gray-500'>
          Failed to load files. Please try again later.
        </p>
      </div>
    )
  }

  const folders = files.data?.data
    ?.filter((file) => file.type === 'dir')
    .map((folder) => ({
      id: folder.path,
      name: folder.name,
      assetCount: folder.asset_count as number, // Needs to be implemented
      updatedOn: new Date(folder.timestamp).toLocaleDateString(),
    }))
  const fileItems = files.data?.data
    ?.filter((file) => file.type === 'file')
    .map((folder) => ({
      id: folder.path,
      name: folder.name,
      type: getFileType((folder.mimetype as string) || ''),
      format: folder.mimetype || 'unknown',
      size: folder.size ? `${(folder.size / 1024).toFixed(2)} KB` : 'Unknown',
      thumbnail: folder.thumbnailLink || '',
      updatedOn: new Date(folder.timestamp).toLocaleDateString(),
      url: folder.url,
    }))

  return (
    <div className='min-h-screen bg-white p-4 md:p-6'>
      <div className='mx-auto max-w-7xl space-y-6'>
        {/* Header */}
        <MediaStorageHeader
          onSearch={onSearch}
          searchQuery={search}
          handleChangeDrive={handleChangeDrive}
          storageDrive={storage?.provider as string}
          isLoading={isLoading}
        />

        {/* Controls */}
        <MediaStorageControls
          onSort={handleSort}
          onViewModeChange={handleChangeViewMode}
          sortBy={sortBy}
          viewMode={viewMode}
          onAddFile={handleUploadFiles}
          onAddFolder={() => setCreateFolderOpen(true)}
          isLoading={loadingCreation}
        />

        {/* Folders Section */}
        {folders.length > 0 && (
          <FoldersSection
            folders={folders ?? []}
            onFolderSelect={(folder) =>
              router.navigate({
                to: '/$identifier/media-storage',
                //@ts-ignore
                search: (old) => ({
                  page: old?.page,
                  per_page: old?.per_page,
                  search: old?.search,
                  sort_by: old?.sort_by,
                  sort_direction: old?.sort_direction,
                  folder: folder.id,
                }),
              })
            }
            isTrashEnabled={isTrashEnabled}
          />
        )}

        {updatingStorageProvider && <StorageLoading />}
        {/* Files Section */}
        <FilesSection
          // @ts-ignore
          files={fileItems ?? []}
          onFileSelect={setPreviewFile}
          viewMode={viewMode}
          isTrashEnabled={isTrashEnabled}
        />

        {fileItems.length > 0 && (
          <TokenPagination
            nextPageToken={files.data.nextPageToken}
            perPage={files.data.per_page}
            onPageChange={(token) => {
              router.navigate({
                to: '/$identifier/media-storage',
                //@ts-ignore
                search: (old) => ({
                  page: old?.page,
                  per_page: old?.per_page,
                  search: old?.search,
                  sort_by: old?.sort_by,
                  sort_direction: old?.sort_direction,
                  folder: old?.folder,
                  pageToken: token,
                  prevPageToken: old?.pageToken || -1,
                }),
                replace: true,
              })
            }}
            onPerPageChange={(perPage) => {
              router.navigate({
                to: '/$identifier/media-storage',
                //@ts-ignore
                search: (old) => ({
                  page: old?.page,
                  per_page: perPage,
                  search: old?.search,
                  sort_by: old?.sort_by,
                  sort_direction: old?.sort_direction,
                  folder: old?.folder,
                }),
                replace: true,
              })
            }}
            prevPageToken={prevPageToken || null}
          />
        )}

        <CreateFolderDialog
          open={createFolderOpen}
          onOpenChange={setCreateFolderOpen}
          onCreateFolder={handleCreateFolder}
          isLoading={loadingCreation}
        />

        <FilePreviewModal
          isOpen={!!previewFile}
          onClose={() => setPreviewFile(null)}
          file={previewFile as FileItem}
        />
      </div>
    </div>
  )
}
