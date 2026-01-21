import React, { useCallback, useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import BillingTableToolbar from "./components/BillingTableToolbar"
import { useNavigate, useParams } from "@tanstack/react-router"
import { getBillingColumns } from "./components/BillingColumns"
import { useBills } from "./hooks/useBilling"
import Pagination from "@/components/pagination/pagination"
import { useTranslation } from "react-i18next"

const BillingTableSkeleton = () => (
  <Card className="w-full rounded-xl bg-white py-0 pt-1 shadow-sm">
    <CardContent className="p-0">
      <div className="flex items-center justify-between border-b p-4">
        <Skeleton className="h-8 w-40" />
        <div className="flex gap-2">
          {[...Array(2)].map((_, i) => (
            <Skeleton key={i} className="h-8 w-24" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-7 gap-4 border-b px-6 py-3">
        {[...Array(7)].map((_, i) => (
          <Skeleton key={i} className="h-4 w-20" />
        ))}
      </div>

      <div className="divide-y">
        {[...Array(6)].map((_, row) => (
          <div key={row} className="grid grid-cols-7 gap-4 px-6 py-4">
            {[...Array(7)].map((_, col) => (
              <Skeleton key={col} className="h-4 w-24" />
            ))}
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
)

const BillingListView: React.FC = () => {
  const navigate = useNavigate()
  const { identifier } = useParams({ from: "/$identifier/_authenticated/billing/" as any })
  const [page, setPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const { t, i18n } = useTranslation()
  const { data: billings, isLoading, isError } = useBills(page, searchQuery, i18n.language)

  const columns = useMemo(() => getBillingColumns({ setPage, t }), [billings])

  const handleAddBilling = useCallback(() => {
    navigate({ to: `/${identifier}/billing/add` })
  }, [identifier, navigate])

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchQuery(value)
  }

  if (isError) {
    return (
      <Card className="p-6 text-center text-red-600">
        {t('billing.failed_load')}
      </Card>
    )
  }

  let content
  if (isLoading) {
    content = <BillingTableSkeleton />
  } else if (!billings || billings.data.length === 0) {
    content = (
      <div className="p-8 text-center text-gray-500 border rounded-lg">
        {t('billing.no_records')}
      </div>
    )
  } else {
    content = (
      <CommonTable
        columns={columns}
        data={billings.data}
        disableRowClick
      />
    )
  }

  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none bg-white py-0 pt-1">
        <CardContent className="p-0">
          <BillingTableToolbar onAddBilling={handleAddBilling} onSearch={handleSearchChange} searchQuery={searchQuery} />
          {content}
        </CardContent>
      </Card>
      {billings?.meta && billings.data.length > 0 && (
        <Pagination
          page={billings.meta.current_page}
          total={billings.meta.total}
          pageSize={billings.meta.per_page}
          lastSize={billings.meta.last_page}
          onPageChange={setPage}
        />
      )}
    </>
  )
}

export default React.memo(BillingListView)
