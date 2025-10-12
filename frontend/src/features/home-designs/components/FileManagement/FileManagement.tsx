// components/FileManagement/FileManagement.tsx
import { useState, useEffect, useCallback, useMemo } from 'react'
import { useReactTable, getCoreRowModel } from '@tanstack/react-table'
import { FileRecord } from '@/types/filemanagement'
import { Plus } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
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

function TableSkeleton() {
  return (
    <Card className='w-full rounded-xl bg-white shadow-sm'>
      <CardContent className='p-0'>
        <div className='flex items-center justify-between border-b p-4'>
          <Skeleton className='h-8 w-40' />
          <div className='flex gap-2'>
            <Skeleton className='h-8 w-24' />
            <Skeleton className='h-8 w-24' />
          </div>
        </div>

        <div className='grid grid-cols-6 gap-4 border-b px-6 py-3'>
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className='h-4 w-20' />
          ))}
        </div>

        <div className='divide-y'>
          {[...Array(6)].map((_, row) => (
            <div key={row} className='grid grid-cols-6 gap-4 px-6 py-4'>
              {[...Array(6)].map((_, col) => (
                <Skeleton key={col} className='h-4 w-24' />
              ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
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
if (isLoading) {
    return <TableSkeleton />
  }
  return (
    <div className='relative w-full space-y-6'>
      {mode === 'view' && (
        <div className='flex justify-end'>
          <Button onClick={handleAddNew} className='flex items-center gap-2'>
            <Plus className='h-4 w-4' />
            Add File
          </Button>
        </div>
      )}

      {/* Show form only in add/edit mode */}
      {(mode === 'add' || mode === 'edit') && (
        <Card className='relative z-0 w-full rounded-xl shadow-sm p-0'>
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
        <Card className='relative z-0 w-full rounded-xl shadow-sm p-0'>
          <CardContent className='p-0'>
            {fileData.length === 0 && !isLoading ? (
              <div className='flex flex-col items-center justify-center py-12'>
                <p className='mt-2 text-sm text-gray-500'>No files yet. Click to add a file.</p>
                {/* <Button onClick={handleAddNew} className='mt-4'>
                  <Plus className='h-4 w-4' />
                  Add File
                </Button> */}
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
