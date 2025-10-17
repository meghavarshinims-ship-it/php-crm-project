import React, { useEffect, useState, useCallback } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import type { QmiLot as BaseQmiLot, QmiFilters, QmiResponse } from '@/types/qmi'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CommonTable,
  CustomFooter,
} from '@/components/common-table/CommonTable'
import { getQmiColumns } from '@/components/common-table/columns/qmicolumns'
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewHomePagination'
import QmiTableToolbar from './QmiTableToolbar'
import ExportQmiDialog from './dialog/ExportDialog'

function QmiTableSkeleton() {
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

// Create a proper interface that extends the base QmiLot with table-specific fields
interface QmiLotForTable extends BaseQmiLot {
  employeeId: string
  first_name: string
  job_title: string
  city: string
  state?: string
  country?: string
  status?: string
}

interface MetaData {
  meta: {
    total: number
    last_page: number
    per_page: number
  }
  links: any[]
}

interface FilterChangeParams {
  community: string
  homeDesign: string
  status: string
}

const QmiListView: React.FC = () => {
  const [selectedRows, setSelectedRows] = useState<Record<number, boolean>>({})
  const [qmiData, setQmiData] = useState<QmiLotForTable[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [metaData, setMetaData] = useState<MetaData | null>(null)
  const [exportDialogOpen, setExportDialogOpen] = useState(false)
  const [filters, setFilters] = useState<QmiFilters>({
    page: 1,
    search: '',
    community: '',
    status: '',
    home_design: '',
    per_page: 10,
  })
  const [loadingStates, setLoadingStates] = useState<Record<number, boolean>>(
    {}
  )

  const toggleRow = useCallback((e: React.MouseEvent, row: QmiLotForTable) => {
    e.stopPropagation()
    setSelectedRows((prev: Record<number, boolean>) => {
      const newRows = { ...prev }
      if (newRows[row.id]) {
        delete newRows[row.id]
      } else {
        newRows[row.id] = true
      }
      return newRows
    })
  }, [])

  const setLoadingState = useCallback((id: number, loading: boolean) => {
    setLoadingStates((prev) => ({
      ...prev,
      [id]: loading,
    }))
  }, [])

  const fetchQmiData = useCallback(async (currentFilters: QmiFilters) => {
    try {
      setLoading(true)
      // Clear selected rows when fetching new data
      setSelectedRows({})
      // Clear loading states when fetching new data
      setLoadingStates({})

      // Use dynamic import instead of static import
      const { getQmiLots } = await import('@/api/QMI')
      const response: QmiResponse = await getQmiLots(currentFilters)

      const transformedData: QmiLotForTable[] = response.data.map(
        (lot: BaseQmiLot) => ({
          ...lot,
          employeeId: lot.lot_number,
          first_name: lot.lot_number,
          job_title: lot.home_design?.name || 'N/A',
          city: lot.lot_size || 'N/A',
          state: lot.total_price || 'N/A',
          country: lot.community?.name || 'N/A',
          status: lot.lot_status?.name || 'Available',
        })
      )

      setQmiData(transformedData)
      setMetaData({
        meta: {
          total: response.meta.total,
          last_page: response.meta.last_page,
          per_page: response.meta.per_page,
        },
        links: response.links,
      })
    } catch (error) {
      console.error('Error fetching QMI data:', error)
      setQmiData([])
      // Also clear selected rows on error
      setSelectedRows({})
      setLoadingStates({})
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchQmiData(filters)
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [filters, fetchQmiData])

  const onStatusChangeSuccess = useCallback(
    (qmiId: number, newStatus: 'Available' | 'Sold') => {
      setQmiData((prev: QmiLotForTable[]) =>
        prev.map((qmi) =>
          qmi.id === qmiId
            ? {
                ...qmi,
                lot_status: { ...qmi.lot_status, name: newStatus },
              }
            : qmi
        )
      )
    },
    []
  )

  const handleFiltersChange = useCallback((newFilters: FilterChangeParams) => {
    setFilters((prev: QmiFilters) => ({
      ...prev,
      community: newFilters.community === 'all' ? '' : newFilters.community,
      home_design: newFilters.homeDesign === 'all' ? '' : newFilters.homeDesign,
      status: newFilters.status === 'all' ? '' : newFilters.status,
      page: 1,
    }))
  }, [])

  const handlePageChange = useCallback((page: number) => {
    setFilters((prev: QmiFilters) => ({ ...prev, page }))
  }, [])

  // Handle sending email to multiple selected QMI lots
  const handleSendEmail = useCallback((selectedIds: number[]) => {
    try {
      console.log('Sending email to QMI lots:', selectedIds)

      // Clear selection after sending
      setSelectedRows({})

      // You can add your email sending logic here
      // For example:
      // sendBulkQmiEmails({
      //   to_email: 'recipient@example.com',
      //   subject: 'QMI Brochures',
      //   message: 'Please find attached QMI brochures',
      //   qmi_lot_ids: selectedIds
      // });
    } catch (error) {
      console.error('Error sending emails:', error)
    }
  }, [])

  const qmiColumns = React.useMemo(
    () =>
      getQmiColumns({
        selectedRows,
        toggleRow,
        onStatusChangeSuccess,
        loadingStates,
        setLoadingState,
      }) as ColumnDef<QmiLotForTable, any>[],
    [
      selectedRows,
      toggleRow,
      onStatusChangeSuccess,
      loadingStates,
      setLoadingState,
    ]
  )

  const table = useReactTable({
    data: qmiData,
    columns: qmiColumns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  // Get selected row IDs and count
  const selectedRowIds = Object.keys(selectedRows).map((id) => parseInt(id))
  const selectedRowsCount = selectedRowIds.length

  if (loading) {
    return <QmiTableSkeleton />
  }

  return (
    <>
      <Card className='w-full rounded-xl bg-white py-0 pt-1 shadow-sm'>
        <CardContent className='p-0'>
          <QmiTableToolbar
            onApplyFilter={handleFiltersChange}
            onFilterChange={handleFiltersChange}
            currentFilters={{
              community: filters.community || '',
              homeDesign: filters.home_design || '',
              status: filters.status || '',
            }}
            selectedRowsCount={selectedRowsCount}
            selectedRowIds={selectedRowIds}
            onSendEmail={handleSendEmail}
            onExportClick={() => setExportDialogOpen(true)}
          />
          {qmiData.length === 0 && !loading ? (
            <Card>
              <p className='py-6 text-center text-gray-500'>
                No QMI lots found
              </p>
            </Card>
          ) : (
            <CommonTable
              columns={qmiColumns}
              data={qmiData}
              disableRowClick={true}
            />
          )}
        </CardContent>
      </Card>

      {qmiData.length > 0 && metaData && (
        <DataTableNewPagination
          table={table}
          children={<CustomFooter />}
          moduleName='qmi'
          externalMetaData={metaData}
          currentPage={filters.page || 1}
          onPageChange={handlePageChange}
        />
      )}

      {
        <div style={{ display: 'none' }}>
          <ExportQmiDialog
            open={exportDialogOpen}
            setOpen={setExportDialogOpen}
            selectedRowIds={selectedRowIds}
            selectedRowsCount={selectedRowsCount}
          />
        </div>
      }
    </>
  )
}

export default QmiListView
