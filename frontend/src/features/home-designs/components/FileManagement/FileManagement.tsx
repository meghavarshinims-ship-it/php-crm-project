// components/FileManagement/FileManagement.tsx
import { useState, useEffect, useCallback, useMemo } from 'react'
import { useReactTable, getCoreRowModel } from '@tanstack/react-table'
import { FileRecord } from '@/types/filemanagement'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { getFileManagementList } from '@/api/HomeDesign'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import { filemanagementColumns } from '@/components/common-table/columns/filemanagementColumns'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewHomePagination'
import { FileManagementForm } from './FileManagementForm'

interface FileManagementProps {
  homeDesignId: number
  refreshTrigger?: number
  onSuccess?: () => void // Add this prop
}

function FullPageSkeleton() {
  return (
    <div className='absolute inset-0 z-50 flex flex-col gap-4 bg-white p-6'>
      <Skeleton className='h-10 w-1/3 rounded-md' />
      {[...Array(5)].map((_, i) => (
        <div key={i} className='grid grid-cols-7 items-center gap-4'>
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
          <Skeleton className='h-6 w-full' />
        </div>
      ))}
      <Skeleton className='mt-4 h-10 w-1/4 rounded-md' />
    </div>
  )
}

const FileManagement = ({
  homeDesignId,
  refreshTrigger = 0,
  onSuccess, // Destructure the prop
}: FileManagementProps) => {
  const [fileData, setFileData] = useState<FileRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [metaData, setMetaData] = useState<{
    meta: {
      total: number
      last_page: number
      per_page: number
      current_page?: number
    }
    links: any
  } | null>(null)
  const [mode, setMode] = useState<'view' | 'add' | 'edit'>('view')
  const [editData, setEditData] = useState<FileRecord | null>(null)

  const fetchFiles = useCallback(
    async (page: number = 1) => {
      try {
        setIsLoading(true)
        const response = await getFileManagementList(homeDesignId, { page })

        setMetaData({
          meta: response.data.meta,
          links: response.data.links,
        })

        setFileData(response.data.data)
        setCurrentPage(page)
      } catch (error) {
        console.error('Error fetching files:', error)
        toast.error('Failed to load files', { duration: 3000 })
      } finally {
        setIsLoading(false)
      }
    },
    [homeDesignId]
  )

  const handleRefresh = useCallback(() => {
    fetchFiles(currentPage)
    setMode('view')
    setEditData(null)
  }, [fetchFiles, currentPage])

  const handleEdit = useCallback((file: FileRecord) => {
    setEditData(file)
    setMode('edit')
  }, [])

  const handleAddNew = useCallback(() => {
    setEditData(null)
    setMode('add')
  }, [])

  const handleCancel = useCallback(() => {
    setMode('view')
    setEditData(null)
  }, [])

  const handleSuccess = useCallback(() => {
    handleRefresh()
    // Call the external onSuccess callback if provided
    if (onSuccess) {
      onSuccess()
    }
  }, [handleRefresh, onSuccess]) // Add onSuccess to dependencies

  const columns = useMemo(
    () =>
      filemanagementColumns({
        homeDesignId,
        onRefresh: handleRefresh,
        currentPage,
        onEdit: handleEdit,
      }),
    [homeDesignId, handleRefresh, currentPage, handleEdit]
  )

  useEffect(() => {
    fetchFiles(1)
  }, [fetchFiles, refreshTrigger])

  const handlePageChange = useCallback(
    (page: number) => {
      fetchFiles(page)
    },
    [fetchFiles]
  )

  const table = useReactTable({
    data: fileData,
    columns,
    state: {},
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <div className='relative w-full space-y-6'>
      {isLoading && <FullPageSkeleton />}

      {/* Show only in view mode */}
      {mode === 'view' && (
        <div className='flex justify-end'>
          <Button onClick={handleAddNew} className='flex items-center gap-2'>
            <Plus className='h-4 w-4' />
            Add New File
          </Button>
        </div>
      )}

      {/* Show form only in add/edit mode */}
      {(mode === 'add' || mode === 'edit') && (
        <Card className='relative z-0 w-full rounded-xl shadow-sm'>
          <CardContent className='p-6'>
            <div className='mb-6 flex items-center justify-between'>
              <h3 className='text-lg font-semibold'>
                {mode === 'edit' ? 'Edit File' : 'Add New File'}
              </h3>
              <Button variant='outline' onClick={handleCancel}>
                Cancel
              </Button>
            </div>
            <FileManagementForm
              homeDesignId={homeDesignId}
              onSuccess={handleSuccess}
              editData={editData}
              onCancelEdit={handleCancel}
              mode={mode}
            />
          </CardContent>
        </Card>
      )}

      {/* Show table only in view mode */}
      {mode === 'view' && (
        <Card className='relative z-0 w-full rounded-xl shadow-sm'>
          <CardContent className='p-0'>
            {fileData.length === 0 && !isLoading ? (
              <div className='flex flex-col items-center justify-center py-12'>
                <p className='mt-2 text-sm text-gray-500'>No files found.</p>
                <Button onClick={handleAddNew} className='mt-4'>
                  <Plus className='mr-2 h-4 w-4' />
                  Add First File
                </Button>
              </div>
            ) : (
              <div
                className={isLoading ? 'pointer-events-none opacity-50' : ''}
              >
                <CommonTable<FileRecord> columns={columns} data={fileData} />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Show pagination only in view mode */}
      {mode === 'view' && fileData.length > 0 && metaData && (
        <DataTableNewPagination
          table={table}
          moduleName='filemanagement'
          externalMetaData={metaData}
          currentPage={currentPage}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  )
}

export default FileManagement
