import { useEffect, useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import BillingOverview from "./BillingOverview"
import { getInvoiceColumns } from "@/features/invoice/components/InvoiceColumns"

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

interface Invoice {
  id: number
  client: string
  frequency: string
  total: string
  paid: string
  due: string
  createdDate: string
  billDate: string
  dueDate: string
  status: "Paid" | "Pending" | "Overdue"
  paymentDate: string
}

export default function BillingAccount() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)

  const columns = useMemo(() => getInvoiceColumns(), [])

  // 🧠 Simulate API call with setTimeout
  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => {
      const data: Invoice[] = [
        {
          id: 1,
          client: "TechNova Solutions",
          frequency: "Monthly",
          total: "$2,500",
          paid: "$2,000",
          due: "$500",
          createdDate: "2025-01-10",
          billDate: "2025-01-15",
          dueDate: "2025-01-25",
          status: "Pending",
          paymentDate: "-",
        },
        {
          id: 2,
          client: "BuildSmart Contractors",
          frequency: "Quarterly",
          total: "$1,200",
          paid: "$1,200",
          due: "$0",
          createdDate: "2025-02-01",
          billDate: "2025-02-05",
          dueDate: "2025-02-20",
          status: "Paid",
          paymentDate: "2025-02-18",
        },
        {
          id: 3,
          client: "GreenWorld Energy",
          frequency: "Yearly",
          total: "$5,000",
          paid: "$3,000",
          due: "$2,000",
          createdDate: "2025-03-20",
          billDate: "2025-03-25",
          dueDate: "2025-04-05",
          status: "Overdue",
          paymentDate: "-",
        },
      ]
      setInvoices(data)
      setLoading(false)
    }, 600)

    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="space-y-6">
      {/* Top Billing Summary */}
      <BillingOverview />

      {/* Table / Skeleton / Empty */}
      {loading ? (
        <BillingTableSkeleton />
      ) : invoices.length > 0 ? (
        <Card className="bg-white shadow-sm rounded-xl py-0">
          <CardContent className="p-0">
            <h3 className='py-4 px-6 text-base font-bold'>Invoices</h3>
            <CommonTable columns={columns} data={invoices} disableRowClick />
          </CardContent>
        </Card>
      ) : (
        <Card className="p-6 text-center text-gray-500 bg-white">
          No billing records found.
        </Card>
      )}

      {/* Pagination - temporarily disabled */}
      {/* 
      <Pagination
        page={1}
        total={invoices.length}
        pageSize={5}
        lastSize={1}
        onPageChange={() => {}}
      />
      */}
    </div>
  )
}
