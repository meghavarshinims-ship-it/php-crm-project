import React, { useEffect, useState, useCallback } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import Pagination from '@/components/pagination/pagination'
import BillingTableToolbar from './components/BillingTableToolbar'
import { getBillingColumns, Billing } from './components/BillingColumns'
import { useNavigate, useParams } from '@tanstack/react-router'

function BillingTableSkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white py-0 pt-1 shadow-sm">
      <CardContent className="p-0">
        <div className="flex items-center justify-between border-b p-4">
          <Skeleton className="h-8 w-40" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
        <div className="grid grid-cols-6 gap-4 border-b px-6 py-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-4 w-20" />
          ))}
        </div>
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

const BillingListView: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [billings, setBillings] = useState<Billing[]>([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [perPage] = useState(10)
  const navigate = useNavigate()
  const { identifier } = useParams({ from: '/$identifier/_authenticated/billing/' as any })

  useEffect(() => {
    setLoading(true)
    const timeout = setTimeout(() => {
      const staticBillingData: Billing[] = [
        {
          id: 1,
          client: 'TechNova Solutions',
          resellerName: 'Reseller A',
          package: 'Pro Plan',
          userCount: 25,
          type: 'Software License',
          frequency: 'Monthly',
          createdDate: '2025-01-10',
          billDate: '2025-01-15',
          dueDays: 10,
          amount: '$2,500',
        },
        {
          id: 2,
          client: 'BuildSmart Contractors',
          resellerName: 'Reseller B',
          package: 'Basic Plan',
          userCount: 10,
          type: 'Maintenance',
          frequency: 'Quarterly',
          createdDate: '2025-02-01',
          billDate: '2025-02-05',
          dueDays: 15,
          amount: '$1,200',
        },
        {
          id: 3,
          client: 'GreenWorld Energy',
          resellerName: 'Reseller A',
          package: 'Enterprise Plan',
          userCount: 50,
          type: 'Consulting',
          frequency: 'Yearly',
          createdDate: '2025-03-20',
          billDate: '2025-03-25',
          dueDays: 20,
          amount: '$5,000',
        },
        {
          id: 4,
          client: 'SkyHigh Developments',
          resellerName: 'Reseller C',
          package: 'Starter Plan',
          userCount: 8,
          type: 'Subscription',
          frequency: 'Monthly',
          createdDate: '2025-04-05',
          billDate: '2025-04-10',
          dueDays: 5,
          amount: '$800',
        },
        {
          id: 5,
          client: 'Oceanic Tech',
          resellerName: 'Reseller D',
          package: 'Business Plan',
          userCount: 15,
          type: 'Hardware Supply',
          frequency: 'One-time',
          createdDate: '2025-05-18',
          billDate: '2025-05-20',
          dueDays: 7,
          amount: '$3,400',
        },
        {
          id: 6,
          client: 'MetroBuild Group',
          resellerName: 'Reseller E',
          package: 'Pro Plan',
          userCount: 20,
          type: 'Engineering Support',
          frequency: 'Quarterly',
          createdDate: '2025-06-02',
          billDate: '2025-06-08',
          dueDays: 12,
          amount: '$2,000',
        },
      ]
      setBillings(staticBillingData)
      setLoading(false)
    }, 600)
    return () => clearTimeout(timeout)
  }, [])

  const handleDelete = useCallback((id: number) => {
    setBillings((prev) => prev.filter((b) => b.id !== id))
  }, [])

  const handleSearch = useCallback((query: string) => {
    setSearch(query.toLowerCase())
  }, [])

  const handleAddBilling = () => {
    navigate({ to: `/${identifier}/billing/add` })
  }

  const filteredBillings = billings.filter(
    (b) =>
      b.client.toLowerCase().includes(search) ||
      b.type.toLowerCase().includes(search) ||
      b.frequency.toLowerCase().includes(search) ||
      b.resellerName.toLowerCase().includes(search) ||
      b.package.toLowerCase().includes(search)
  )

  const paginatedData = filteredBillings.slice((page - 1) * perPage, page * perPage)

  const billingColumns = React.useMemo(
    () => getBillingColumns(handleDelete) as ColumnDef<Billing, any>[],
    [handleDelete]
  )

  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none bg-white py-0 pt-1">
        <CardContent className="p-0">
          <BillingTableToolbar onSearch={handleSearch} onAddBilling={handleAddBilling} />
          {loading ? (
            <BillingTableSkeleton />
          ) : filteredBillings.length === 0 ? (
            <Card>
              <p className="py-6 text-center text-gray-500">No billing records found</p>
            </Card>
          ) : (
            <CommonTable columns={billingColumns} data={paginatedData} disableRowClick={true} />
          )}
        </CardContent>
      </Card>
      {filteredBillings.length > 0 && (
        <Pagination
          page={page}
          total={filteredBillings.length}
          pageSize={perPage}
          lastSize={Math.ceil(filteredBillings.length / perPage)}
          onPageChange={setPage}
        />
      )}
    </>
  )
}

export default BillingListView
