import React, { useCallback, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import ResellerTableToolbar from "./components/ResellerTableToolbar"
import { useNavigate, useParams } from "@tanstack/react-router"
import { getResellerColumns } from "./components/ResellerColumns"
import { useResellers } from "./hooks/useReseller"
import Pagination from "@/components/pagination/pagination"

const ResellerTableSkeleton = () => (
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

const ResellerListView: React.FC = () => {
  const navigate = useNavigate()
  const { identifier } = useParams({ from: "/$identifier/_authenticated/reseller/" as any })
  const { t , i18n} = useTranslation()
  const [page, setPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState("")

  // Fetch data using react-query hook
  const { data: resellers, isLoading, isError } = useResellers(page, searchQuery, i18n.language)

  // Define table columns
  const columns = useMemo(() => getResellerColumns({ setPage, t }), [setPage, t])

  // Handle add reseller
  const handleAddReseller = useCallback(() => {
    navigate({ to: `/${identifier}/reseller/add` })
  }, [identifier, navigate])

  // Handle search input
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
  }

  // Error state
  if (isError) {
    return (
      <Card className="p-6 text-center text-red-600">
        {t("reseller.errors.load_failed", {
          defaultValue: "Failed to load reseller data. Please try again later.",
        })}
      </Card>
    )
  }

  // Main content based on state
  let content
  if (isLoading) {
    content = <ResellerTableSkeleton />
  } else if (!resellers || resellers.data.length === 0) {
    content = (
      <div className="p-8 text-center text-gray-500 border-t">
        {t("reseller.empty", { defaultValue: "No reseller records found." })}
      </div>
    )
  } else {
    content = (
      <CommonTable
        columns={columns}
        data={resellers.data}
        disableRowClick
      />
    )
  }

  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none bg-white py-0 pt-1">
        <CardContent className="p-0">
          <ResellerTableToolbar
            onAddReseller={handleAddReseller}
            onSearch={handleSearchChange}
            searchQuery={searchQuery}
          />
          {content}
        </CardContent>
      </Card>

      {resellers?.meta && resellers.data.length > 0 && (
        <Pagination
          page={resellers.meta.current_page}
          total={resellers.meta.total}
          pageSize={resellers.meta.per_page}
          lastSize={resellers.meta.last_page}
          onPageChange={setPage}
        />
      )}
    </>
  )
}

export default React.memo(ResellerListView)
