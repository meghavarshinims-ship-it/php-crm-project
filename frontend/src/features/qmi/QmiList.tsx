import React, { useEffect, useState, useCallback } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import type { QmiLot as BaseQmiLot, QmiFilters, QmiResponse } from '@/types/qmi'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import { getQmiColumns } from '@/components/common-table/columns/qmicolumns'
import QmiTableToolbar from './QmiTableToolbar'
import ExportQmiDialog from './dialog/ExportDialog'
import Pagination from '@/components/pagination/pagination'
import { useTranslation } from 'react-i18next'

function QmiTableSkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="p-0">

        {/* Header */}
        <div className="flex items-center justify-between border-b p-4">
          <Skeleton className="h-8 w-40" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>

        {/* Column skeleton */}
        <div className="grid grid-cols-6 gap-4 border-b px-6 py-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-4 w-20" />
          ))}
        </div>

        {/* Row skeleton */}
        <div className="divide-y">
          {[...Array(6)].map((_, row) => (
            <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
              {[...Array(6)].map((_, col) => (
                <Skeleton key={col} className="h-4 w-24" />
              ))}
            </div>
          ))}
        </div>

      </CardContent>
    </Card>
  )
}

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
  const { t, i18n } = useTranslation()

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

  const [loadingStates, setLoadingStates] = useState<Record<number, boolean>>({})

  const toggleRow = useCallback((e: React.MouseEvent, row: QmiLotForTable) => {
    e.stopPropagation()
    setSelectedRows((prev) => {
      const updated = { ...prev }
      if (updated[row.id]) delete updated[row.id]
      else updated[row.id] = true
      return updated
    })
  }, [])

  const setLoadingState = useCallback((id: number, loading: boolean) => {
    setLoadingStates((prev) => ({ ...prev, [id]: loading }))
  }, [])

  const fetchQmiData = useCallback(async (currentFilters: QmiFilters) => {
    try {
      setLoading(true)
      setSelectedRows({})
      setLoadingStates({})

      const { getQmiLots } = await import('@/api/QMI')
      const response: QmiResponse = await getQmiLots(currentFilters, i18n.language)

      const transformedData: QmiLotForTable[] = response.data.map((lot) => ({
        ...lot,
        employeeId: lot.lot_number,
        first_name: lot.lot_number,
        job_title: lot.home_design?.name || t('qmi.not_available'),
        city: lot.lot_size || t('qmi.not_available'),
        state: lot.total_price || t('qmi.not_available'),
        country: lot.community?.name || t('qmi.not_available'),
        status: lot.lot_status?.name || t('qmi.available')
      }))

      setQmiData(transformedData)
      setMetaData({
        meta: {
          total: response.meta.total,
          last_page: response.meta.last_page,
          per_page: response.meta.per_page
        },
        links: response.links
      })
    } catch (err) {
      console.error(t('qmi.fetch_error'), err)
      setQmiData([])
      setSelectedRows({})
      setLoadingStates({})
    } finally {
      setLoading(false)
    }
  }, [t, i18n.language])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchQmiData(filters)
    }, 300)
    return () => clearTimeout(timer)
  }, [filters, fetchQmiData])

  const onStatusChangeSuccess = useCallback((id: number, newStatus: 'Available' | 'Sold') => {
    setQmiData((prev) =>
      prev.map((qmi) =>
        qmi.id === id
          ? { ...qmi, lot_status: { ...qmi.lot_status, name: newStatus } }
          : qmi
      )
    )
  }, [])

  const handleFiltersChange = useCallback((newFilters: FilterChangeParams) => {
    setFilters((prev) => ({
      ...prev,
      community: newFilters.community === 'all' ? '' : newFilters.community,
      home_design: newFilters.homeDesign === 'all' ? '' : newFilters.homeDesign,
      status: newFilters.status === 'all' ? '' : newFilters.status,
      page: 1
    }))
  }, [])

  const handlePageChange = useCallback((page: number) => {
    setFilters((prev) => ({ ...prev, page }))
  }, [])

  const handleSendEmail = useCallback((selectedIds: number[]) => {
    console.log('Email sent to:', selectedIds)
    setSelectedRows({})
  }, [])

  const qmiColumns = React.useMemo(
    () =>
      getQmiColumns({
        selectedRows,
        toggleRow,
        onStatusChangeSuccess,
        loadingStates,
        setLoadingState
      }) as ColumnDef<QmiLotForTable, any>[],
    [selectedRows, toggleRow, onStatusChangeSuccess, loadingStates, setLoadingState]
  )

  const selectedRowIds = Object.keys(selectedRows).map(Number)
  const selectedRowsCount = selectedRowIds.length

  return (
    <>
      <Card className="w-full bg-white py-0 pt-1">
        <CardContent className="pl-3 pr-3 pb-3">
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

          {loading ? (
            <QmiTableSkeleton />
          ) : (
            <CommonTable 
              columns={qmiColumns} 
              data={qmiData} 
              disableRowClick 
              emptyState={
                <p className="py-6 text-center text-gray-500 text-[16px]">
                  {t('qmi.no_data')}
                </p>
              }
            />
          )}
        </CardContent>
      </Card>

      {metaData && qmiData.length > 0 && (
        <Pagination
          page={filters.page ?? 1}
          total={metaData.meta.total}
          pageSize={metaData.meta.per_page}
          lastSize={metaData.meta.last_page}
          onPageChange={handlePageChange}
        />
      )}

      <div style={{ display: 'none' }}>
        <ExportQmiDialog
          open={exportDialogOpen}
          setOpen={setExportDialogOpen}
          selectedRowIds={selectedRowIds}
          selectedRowsCount={selectedRowsCount}
        />
      </div>
    </>
  )
}

export default QmiListView
