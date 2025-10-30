import React, { useEffect, useState, useMemo, useCallback } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import Pagination from '@/components/pagination/pagination'
import { getInvoiceColumns, type Invoice } from './components/InvoiceColumns'
import InvoiceTableToolbar from './components/InvoiceTableToolbar'
import InvoiceSummary from './components/InvoiceSummaryCharts'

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
  const [loading, setLoading] = useState(true)
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [perPage] = useState(10)

  // ✅ Simulated API load
  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => {
      const data: Invoice[] = [
        {
          id: 1,
          client: 'TechNova Solutions',
          type: 'Software License',
          frequency: 'Monthly',
          total: '$2,500',
          paid: '$2,000',
          due: '$500',
          createdDate: '2025-01-10',
          billDate: '2025-01-15',
          dueDate: '2025-01-25',
          status: 'Pending',
          paymentDate: '-',
        },
        {
          id: 2,
          client: 'BuildSmart Contractors',
          type: 'Maintenance',
          frequency: 'Quarterly',
          total: '$1,200',
          paid: '$1,200',
          due: '$0',
          createdDate: '2025-02-01',
          billDate: '2025-02-05',
          dueDate: '2025-02-20',
          status: 'Paid',
          paymentDate: '2025-02-18',
        },
        {
          id: 3,
          client: 'GreenWorld Energy',
          type: 'Consulting',
          frequency: 'Yearly',
          total: '$5,000',
          paid: '$3,000',
          due: '$2,000',
          createdDate: '2025-03-20',
          billDate: '2025-03-25',
          dueDate: '2025-04-05',
          status: 'Overdue',
          paymentDate: '-',
        },
      ]
      setInvoices(data)
      setLoading(false)
    }, 600)

    return () => clearTimeout(timer)
  }, [])

  // ✅ Search handler
  const handleSearch = useCallback((query: string) => {
    setSearch(query.toLowerCase())
    setPage(1)
  }, [])

  // ✅ Filtered invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((i) =>
      [i.client, i.type, i.frequency, i.status]
        .join(' ')
        .toLowerCase()
        .includes(search)
    )
  }, [invoices, search])

  // ✅ Paginated data
  const paginatedData = useMemo(
    () => filteredInvoices.slice((page - 1) * perPage, page * perPage),
    [filteredInvoices, page, perPage]
  )

  // ✅ Columns definition (no delete now)
  const invoiceColumns = useMemo(() => getInvoiceColumns(), [])

  return (
    <>
      <div className='w-full mb-5'>
        <InvoiceSummary />
      </div>
      <Card className="w-full rounded-xl bg-white py-0 shadow-sm">
        <CardContent className="p-0">
          <InvoiceTableToolbar onSearch={handleSearch} />
          {loading ? (
            <InvoiceTableSkeleton />
          ) : filteredInvoices.length === 0 ? (
            <Card className="shadow-none border-none">
              <p className="py-6 text-center text-gray-500">No invoices found</p>
            </Card>
          ) : (
            <CommonTable
              columns={invoiceColumns}
              data={paginatedData}
              disableRowClick
            />
          )}
        </CardContent>
      </Card>

      {filteredInvoices.length > 0 && (
        <Pagination
          page={page}
          total={filteredInvoices.length}
          pageSize={perPage}
          lastSize={Math.ceil(filteredInvoices.length / perPage)}
          onPageChange={setPage}
        />
      )}
    </>
  )
}

export default InvoiceListView
