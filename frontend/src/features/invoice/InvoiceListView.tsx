import React, { useState, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import Pagination from '@/components/pagination/pagination'
import { getInvoiceColumns } from './components/InvoiceColumns'
import InvoiceTableToolbar from './components/InvoiceTableToolbar'
import InvoiceSummary from './components/InvoiceSummaryCharts'
import { useInvoice } from './hooks/useInvoice'

// ✅ Skeleton while loading
const InvoiceTableSkeleton: React.FC = () => (
  <Card className="w-full rounded-xl bg-white shadow-sm">
    <CardContent className="p-0">
      <div className="flex items-center justify-between border-b p-4">
        <Skeleton className="h-8 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>
      <div className="grid grid-cols-6 gap-4 border-b px-6 py-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-20" />
        ))}
      </div>
      <div className="divide-y">
        {Array.from({ length: 6 }).map((_, row) => (
          <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
            {Array.from({ length: 6 }).map((_, col) => (
              <Skeleton key={col} className="h-4 w-24" />
            ))}
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
)

const InvoiceListView: React.FC = () => {
  const { t, i18n } = useTranslation()

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [activeTab, setActiveTab] = useState("all")

  const { data: invoiceInfo, isLoading } = useInvoice(page, search, activeTab, undefined, i18n.language)


  // ✅ Search handler
  const handleSearch = useCallback((query: string) => {
    setSearch(query.toLowerCase())
    setPage(1)
  }, [])

  const handleTab = useCallback((query: string) => {
    setActiveTab(query.toLowerCase())
    setPage(1)
  }, [])


  // ✅ Columns definition (no delete now)
  const invoiceColumns = useMemo(() => getInvoiceColumns(t), [t])

  return (
    <>
      <div className='w-full mb-5'>
        <InvoiceSummary summary={invoiceInfo?.meta?.summary} />
      </div>
      <Card className="w-full rounded-xl bg-white py-0 shadow-sm">
        <CardContent className="p-0">
          <InvoiceTableToolbar onSearch={handleSearch} onStatusChange={handleTab} />
          {isLoading ? (
            <InvoiceTableSkeleton />
          ) : invoiceInfo?.data.length === 0 ? (
            <Card className="shadow-none border-none">
              <p className="py-6 text-center text-gray-500">{t('invoice.no_invoice_found')}</p>
            </Card>
          ) : (
            <CommonTable
              columns={invoiceColumns}
              data={invoiceInfo?.data ?? []}
              disableRowClick
            />
          )}
        </CardContent>
      </Card>

      {invoiceInfo?.meta && invoiceInfo.data.length > 0 && (
             <Pagination
               page={invoiceInfo.meta.current_page}
               total={invoiceInfo.meta.total}
               pageSize={invoiceInfo.meta.per_page}
               lastSize={invoiceInfo.meta.last_page}
               onPageChange={setPage}
             />
           )}

    </>
  )
}

export default InvoiceListView
