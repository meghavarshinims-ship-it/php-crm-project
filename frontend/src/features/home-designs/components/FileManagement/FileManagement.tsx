// EmployeeListView.tsx
import { useEffect, useState, useMemo } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable, CustomFooter } from '@/components/common-table/CommonTable'
import { filemanagementColumns } from '@/components/common-table/columns/filemanagementColumns'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination'

export interface FileRecord {
  id: number
  slNo: number
  title: string
  fileName: string
  category: string
  sortOrder: number
  status: 'Offline' | 'Online'
  action?: string
}

// Skeleton Loader
const FileManagementSkeleton = () => (
  <Card className="w-full rounded-xl bg-white shadow-sm">
    <CardContent className="p-0">
      <div className="flex items-center justify-between border-b p-4">
        <Skeleton className="h-8 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>
      <div className="grid grid-cols-8 gap-4 border-b px-6 py-3">
        {[...Array(8)].map((_, i) => (
          <Skeleton key={i} className="h-4 w-20" />
        ))}
      </div>
      <div className="divide-y">
        {[...Array(6)].map((_, row) => (
          <div key={row} className="grid grid-cols-8 gap-4 px-6 py-4">
            {[...Array(8)].map((_, col) => (
              <Skeleton key={col} className="h-4 w-24" />
            ))}
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
)

// Static file data
const staticFileData: FileRecord[] = [
  { id: 1, slNo: 1, title: 'Demo', fileName: 'EMP001.pdf', category: 'Software Engineer', sortOrder: 1, status: 'Online', action: 'View/Edit' },
  { id: 2, slNo: 2, title: 'User', fileName: 'EMP002.pdf', category: 'Product Manager', sortOrder: 2, status: 'Offline', action: 'View/Edit' },
]

const FileManagement = () => {
  const [fileData, setFileData] = useState<FileRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setFileData(staticFileData)
      setLoading(false)
    }, 1000)
    return () => clearTimeout(timer)
  }, [])
  const columns = useMemo(
      () => filemanagementColumns() as ColumnDef<FileRecord, any>[],
      []
  )


  const table = useReactTable({
    data: fileData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  if (loading) return <FileManagementSkeleton />

  return (
    <>
      <Card className="w-full rounded-xl bg-white py-0 shadow-sm">
        <CardContent className="p-0">
          {fileData.length === 0 ? (
            <Card>
              <p className="py-6 text-center text-gray-500">No data found</p>
            </Card>
          ) : (
            <CommonTable columns={columns} data={fileData} disableRowClick />
          )}
        </CardContent>
      </Card>

      {fileData.length > 0 && (
        <DataTableNewPagination table={table} moduleName="employees">
          <CustomFooter />
        </DataTableNewPagination>
      )}
    </>
  )
}

export default FileManagement
