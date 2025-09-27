// components/FileManagement.tsx
import { useState, useEffect, useCallback, useMemo } from 'react'
import { useReactTable, getCoreRowModel } from '@tanstack/react-table'
import { FileRecord } from '@/types/filemanagement'
import { toast } from 'sonner'
import { getFileManagementList } from '@/api/HomeDesign'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import { filemanagementColumns } from '@/components/common-table/columns/filemanagementColumns'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewHomePagination'

interface FileManagementProps {
  homeDesignId: number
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

const FileManagement = ({ homeDesignId }: FileManagementProps) => {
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
  }, [fetchFiles, currentPage])

  // Fix: Use currentPage directly in the column definition
  const columns = useMemo(
    () =>
      filemanagementColumns({
        homeDesignId,
        onRefresh: handleRefresh,
        currentPage, // Pass currentPage as prop
      }),
    [homeDesignId, handleRefresh, currentPage] // Add currentPage to dependencies
  )

  useEffect(() => {
    fetchFiles(1)
  }, [fetchFiles])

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
    // Remove meta from here since it's not working properly
  })

  return (
    <div className='relative w-full'>
      {isLoading && <FullPageSkeleton />}

      <Card className='relative z-0 w-full rounded-xl py-[-1px] shadow-sm'>
        <CardContent className='p-0'>
          {fileData.length === 0 && !isLoading ? (
            <div className='flex flex-col items-center justify-center py-12'>
              <p className='mt-2 text-sm text-gray-500'>No files found.</p>
            </div>
          ) : (
            <div className={isLoading ? 'pointer-events-none opacity-50' : ''}>
              <CommonTable<FileRecord> columns={columns} data={fileData} />
            </div>
          )}
        </CardContent>
      </Card>

      {fileData.length > 0 && metaData && (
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
