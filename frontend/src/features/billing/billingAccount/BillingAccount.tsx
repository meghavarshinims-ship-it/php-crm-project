import { useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import BillingOverview from "./BillingOverview"
import Pagination from "@/components/pagination/pagination"
import { getInvoiceColumns } from "@/features/invoice/components/InvoiceColumns"
import { useInvoice } from "@/features/invoice/hooks/useInvoice"
import { useAuth } from "@/context/AuthContext" // to get logged-in user's company

// 💡 Loading Skeleton for Billing Table
const BillingTableSkeleton = () => (
  <Card className="w-full rounded-xl bg-white shadow-sm">
    <CardContent className="p-6 space-y-4">
      {[...Array(6)].map((_, row) => (
        <div key={row} className="grid grid-cols-6 gap-4">
          {[...Array(6)].map((_, col) => (
            <Skeleton key={col} className="h-5 w-full" />
          ))}
        </div>
      ))}
    </CardContent>
  </Card>
)

export default function BillingAccount() {
  const [page, setPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('all')

  const { company } = useAuth() 

  const { data: invoiceInfo, isLoading } = useInvoice(page, searchQuery, activeTab, company?.id)

  const invoiceColumns = useMemo(() => getInvoiceColumns(), [])

  const invoices = invoiceInfo?.data || []

  return (
    <div className="space-y-6">
      {/* Top Billing Summary */}
      <BillingOverview />

      {/* Table / Skeleton / Empty */}
      {isLoading ? (
        <BillingTableSkeleton />
      ) : invoices.length > 0 ? (
        <Card className="bg-white shadow-sm rounded-xl py-0">
          <CardContent className="p-0">
            <h3 className="py-4 px-6 text-base font-bold">Invoices</h3>
            <CommonTable columns={invoiceColumns} data={invoices} disableRowClick />
          </CardContent>
        </Card>
      ) : (
        <Card className="p-6 text-center text-gray-500 bg-white">
          No Invoice records found.
        </Card>
      )}

      {/* Pagination */}
      {invoiceInfo?.meta && invoices.length > 0 && (
        <Pagination
          page={invoiceInfo.meta.current_page}
          total={invoiceInfo.meta.total}
          pageSize={invoiceInfo.meta.per_page}
          lastSize={invoiceInfo.meta.last_page}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}
