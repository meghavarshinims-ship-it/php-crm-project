// EmployeeListView.tsx
import React, { useEffect, useState } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CommonTable,
  CustomFooter,
} from '@/components/common-table/CommonTable'
import { getQmiColumns } from '@/components/common-table/columns/qmicolumns'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination'
import QmiTableToolbar from './QmiTableToolbar'

// Updated Employee type to include country
export interface Employee {
  id: number
  employeeId: string
  first_name: string
  personal_email?: string
  job_title: string
  city: string
  state?: string
  country?: string // Added
  profile_picture?: string
  status?: string
}

// Skeletons
function EmployeeTableSkeleton() {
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

// Static employee data
const staticEmployees: Employee[] = [
  {
    id: 1,
    employeeId: 'John',
    first_name: 'EMP001',
    job_title: 'Software Engineer',
    city: 'New York',
    state: 'NY',
    country: 'USA',
    status: 'Unsold',
  },
  {
    id: 2,
    employeeId: 'Jane',
    first_name: 'EMP002',
    job_title: 'Product Manager',
    city: 'San Francisco',
    state: 'CA',
    country: 'USA',
    status: 'Sold',
  },
]

const QmiListView = () => {
  const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
  const [employeeData, setEmployeeData] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)

  const toggleRow = (e: React.MouseEvent, row: Employee) => {
    e.stopPropagation()
    setSelectedRows((prev) => {
      const newRows = { ...prev }
      if (newRows[row.id]) delete newRows[row.id]
      else newRows[row.id] = true
      return newRows
    })
  }

  useEffect(() => {
    // Show skeleton then load static data
    const timer = setTimeout(() => {
      setEmployeeData(staticEmployees)
      setLoading(false)
    }, 1000) // 1s skeleton
    return () => clearTimeout(timer)
  }, [])

  const onStatusChangeSuccess = (
    employeeId: number,
    newStatus: 'Unsold' | 'Sold'
  ) => {
    setEmployeeData((prev) =>
      prev.map((emp) =>
        emp.id === employeeId ? { ...emp, status: newStatus } : emp
      )
    )
  }

  const qmiColumns = getQmiColumns({
    selectedRows,
    toggleRow,
    onStatusChangeSuccess,
  }) as ColumnDef<Employee, any>[]

  const table = useReactTable({
    data: employeeData,
    columns: qmiColumns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  if (loading) return <EmployeeTableSkeleton />

  return (
    <>
      <Card className='w-full rounded-xl bg-white py-0 pt-1 shadow-sm'>
        <CardContent className='p-0'>
          <QmiTableToolbar />
          {employeeData.length === 0 ? (
            <Card>
              <p className='py-6 text-center text-gray-500'>No data found</p>
            </Card>
          ) : (
            <CommonTable
              columns={qmiColumns}
              data={employeeData}
              disableRowClick={true}
            />
          )}
        </CardContent>
      </Card>

      {employeeData.length > 0 && (
        <DataTableNewPagination
          table={table}
          children={<CustomFooter />}
          moduleName='employees'
        />
      )}
    </>
  )
}

export default QmiListView
