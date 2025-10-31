import React, { useEffect, useState, useCallback } from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import Pagination from '@/components/pagination/pagination'
import ResellerTableToolbar from './components/ResellerTableToolbar'
import { useNavigate, useParams } from '@tanstack/react-router'
import { getResellerColumns, Reseller } from './components/ResellerColumns'

function ResellerTableSkeleton() {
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

const ResellerListView: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [resellers, setResellers] = useState<Reseller[]>([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [perPage] = useState(10)

  const navigate = useNavigate()
  const { identifier } = useParams({ from: '/$identifier/_authenticated/reseller/' as any })
  useEffect(() => {
    setLoading(true)
    const timeout = setTimeout(() => {
      const staticResellerData: Reseller[] = [
        {
          id: 1,
          resellerName: 'TechNova Distributors',
          companyCount: 12,
          email: 'contact@technova.com',
          mobile: '+91 9876543210',
          status: 'Active',
        },
        {
          id: 2,
          resellerName: 'SkyLink Systems',
          companyCount: 8,
          email: 'info@skylink.com',
          mobile: '+91 9123456780',
          status: 'Active',
        },
        {
          id: 3,
          resellerName: 'GreenWorld Partners',
          companyCount: 15,
          email: 'hello@greenworld.com',
          mobile: '+91 8899001122',
          status: 'Inactive',
        },
        {
          id: 4,
          resellerName: 'BuildSmart Solutions',
          companyCount: 5,
          email: 'sales@buildsmart.com',
          mobile: '+91 7788990011',
          status: 'Active',
        },
        {
          id: 5,
          resellerName: 'Oceanic Networks',
          companyCount: 10,
          email: 'support@oceanicnet.com',
          mobile: '+91 9001234567',
          status: 'Active',
        },
      ]
      setResellers(staticResellerData)
      setLoading(false)
    }, 600)
    return () => clearTimeout(timeout)
  }, [])

  const handleDelete = useCallback((id: number) => {
    setResellers((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const handleSearch = useCallback((query: string) => {
    setSearch(query.toLowerCase())
  }, [])

  const handleAddReseller = () => {
    navigate({ to: `/${identifier}/reseller/add` })
  }

  const filteredResellers = resellers.filter(
    (r) =>
      r.resellerName.toLowerCase().includes(search) ||
      r.email.toLowerCase().includes(search) ||
      r.mobile.toLowerCase().includes(search) ||
      r.status.toLowerCase().includes(search)
  )

  const paginatedData = filteredResellers.slice((page - 1) * perPage, page * perPage)

  const resellerColumns = React.useMemo(
    () => getResellerColumns(handleDelete) as ColumnDef<Reseller, any>[],
    [handleDelete]
  )

  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none bg-white py-0 pt-1">
        <CardContent className="p-0">
          <ResellerTableToolbar onSearch={handleSearch} onAddReseller={handleAddReseller} />
          {loading ? (
            <ResellerTableSkeleton />
          ) : filteredResellers.length === 0 ? (
            <Card>
              <p className="py-6 text-center text-gray-500">No reseller records found</p>
            </Card>
          ) : (
            <CommonTable columns={resellerColumns} data={paginatedData} disableRowClick={true} />
          )}
        </CardContent>
      </Card>

      {filteredResellers.length > 0 && (
        <Pagination
          page={page}
          total={filteredResellers.length}
          pageSize={perPage}
          lastSize={Math.ceil(filteredResellers.length / perPage)}
          onPageChange={setPage}
        />
      )}
    </>
  )
}

export default ResellerListView
