import { useState } from 'react'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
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
import Pagination from '@/components/pagination/pagination'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem
} from "@/components/ui/select"
import { UploadProgressPanel } from './components/UploadProgressPanel'

interface MediaStorageCommonHeaderProps {
  storageDrive?: STORAGE_PROVIDERS | string;
  isLoading: boolean;
  handleChangeDrive: (provider: STORAGE_PROVIDERS) => void;
}

export const MediaStorageCommonHeader: React.FC<MediaStorageCommonHeaderProps> = ({
  storageDrive,
  isLoading,
  handleChangeDrive,
}) => {
  return (
    <MediaStorageHeader
      storageDrive={storageDrive as string}
      isLoading={isLoading}
      handleChangeDrive={handleChangeDrive}
    />
  );
};

export const StorageLoadingSkeleton: React.FC = () => {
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
        <div className='my-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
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
        <div className='my-6 grid grid-cols-1 md:grid-cols-2 gap-4'>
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
    driveStatus: { data: storage, isLoading, ...storageStatus },
    files,
    folders,
    isLoading: loadingCreation ,
    isfolderLoading,
    updatingStorageProvider,
    isTrashEnabled,
    handleChangeDrive,
    handleCreateFolder,
    handleUploadFiles,
     params, setParams,
     allowedExtensions,
     progress,
     setUploadProgress
  } = useMediaStorage()
  const [createFolderOpen, setCreateFolderOpen] = useState(false)
  const [previewFile, setPreviewFile] = useState<FileItem | null>()


  const handlePageChange = (page: number) => {
    setParams(prev => ({ ...prev, page }))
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
    return ( <>
     <div className='min-h-screen bg-white p-4 md:p-6'>
      <div className='mx-auto space-y-6'>
     <MediaStorageCommonHeader
        storageDrive={storage?.provider}
        isLoading={isLoading}
        handleChangeDrive={handleChangeDrive}
      />
    <ConnectionView />
    </div>
    </div>
    </>)
  }

  /*if (!Array.isArray(files.data?.data)) {
    return (
      <div className='flex-col items-center justify-center'>
        <NoFilesIcon width={300} />
        <p className='text-center text-gray-500'>No files found.</p>
      </div>
    )
  }*/

  if (files.isError) {
    return (
      <div className='flex h-full w-full items-center justify-center'>
        <p className='text-center text-gray-500'>
          Failed to load files. Please try again later.
        </p>
      </div>
    )
  }

  const folderInfo = folders.data?.folders?.map((folder) => ({
     id: String(folder.path ?? folder.id),
     name: folder.name ?? folder.title_of_assest ?? "Untitled",
    assetCount: folder?.files_count || 0,
  })) || []

  const fileItems = files.data?.data
    .map((file) => ({
      id: file.path ?? file.id,
      name: file.name,
      type: getFileType((file.mimetype as string) || ''),
      format: file.mimetype || 'unknown',
      size: formatFileSize(file.size ?? 0),
      thumbnail: file.thumbnailLink || '',
      updatedOn: new Date(file.timestamp).toLocaleDateString(),
      url: file.webViewLink || '',
      timestamp: file.timestamp,
       fromType: file?.fromType || '',
    }))

  return (
    <div className='min-h-screen bg-white px-2 md:px-3'>
      <div className='mx-auto space-y-6'>
     
         <MediaStorageCommonHeader
        storageDrive={storage?.provider}
        isLoading={isLoading}
        handleChangeDrive={handleChangeDrive}
      />

        {/* Controls */}
        <MediaStorageControls
          onSearch={onSearch}
          searchQuery={search}
          onSort={handleSort}
          sortBy={sortBy}
          onAddFile={handleUploadFiles}
          onAddFolder={() => setCreateFolderOpen(true)}
          isLoading={loadingCreation}
          isfolderLoading={isfolderLoading}
          allowedExtensions={allowedExtensions}
          breadcrumbs={ folders.data?.breadcrumbs ?? []}
        />

        <UploadProgressPanel progress={progress} onClose={() => setUploadProgress({})} />


       {(isLoading || files.isLoading) ? (
        <StorageLoadingSkeleton />
         ) : (
        <>
        <Breadcrumbs data={ folders.data?.breadcrumbs}  />

        {!isTrashEnabled && folderInfo.length > 0 && (
          <FoldersSection
            folders={folderInfo ?? []}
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
            onViewModeChange={handleChangeViewMode}
        />

      
        <div className="flex justify-end items-center gap-2 mt-4">


          <Pagination
            page={Number(params.page)}
            total={files.data?.meta.total ?? 0}
            pageSize={files.data?.meta.per_page ?? 10}
            lastSize={files.data?.meta.last_page ?? 1}
            onPageChange={handlePageChange}
          />

            <Select
            value={String(params.per_page || 10)}
            onValueChange={(value) =>
              setParams(prev => ({ ...prev, per_page: Number(value), page: 1 }))
            }
          >
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Per page" />
            </SelectTrigger>

            <SelectContent>
              {[10, 25, 50, 75, 100].map(size => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

        </div>

       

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
        />
        </>) }
      </div>
    </div>
  )
}
