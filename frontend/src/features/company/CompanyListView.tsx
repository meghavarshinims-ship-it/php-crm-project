import React, { useMemo, useCallback, useState } from "react"
import { useTranslation } from "react-i18next"
// import { ColumnDef } from "@tanstack/react-table"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import { getCompanyColumns, Company } from "./components/CompanyColumns"
import Pagination from "@/components/pagination/pagination"
import { useCompanies, } from "./hooks/useCompany"
import CompanyTableToolbar from "./components/CompanyTableToolbar"
import { useNavigate, useParams } from "@tanstack/react-router"
import { useAuth } from "@/context/AuthContext"

// ✅ Define expected API response type
interface CompanyListResponse {
  data: Company[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

const CompanyTableSkeleton: React.FC = () => (
  <Card className="w-full rounded-xl bg-white shadow-sm">
    <CardContent className="p-0">
      <div className="flex items-center justify-between border-b p-4">
        <Skeleton className="h-8 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>

      <div className="grid grid-cols-7 gap-4 border-b px-6 py-3">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-4 w-20" />
        ))}
      </div>

      <div className="divide-y">
        {[...Array(3)].map((_, row) => (
          <div key={row} className="grid grid-cols-7 gap-4 px-6 py-4">
            {[...Array(3)].map((_, col) => (
              <Skeleton key={col} className="h-4 w-24" />
            ))}
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
)

const CompanyListView: React.FC = () => {
  const navigate = useNavigate()
  const { identifier } = useParams({ from: "/$identifier/_authenticated/company/" as any })
  const { t, i18n } = useTranslation()
  const [page, setPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState("")
  // ✅ Sorting State
  const [sorting, setSorting] = useState<any>([{ id: "created_at", desc: true }])

  // Extract for API
  const sortBy = sorting.length > 0 ? sorting[0].id : "created_at"
  const sortOrder = sorting.length > 0 && sorting[0].desc ? "desc" : "asc"

  const { company } = useAuth()
  const isReseller = company?.is_reseller ? company.is_reseller : false

  // ✅ Fetch companies
  const {
    data: companies,
    isLoading,
    isError,
  } = useCompanies(
    page,
    searchQuery,
    company?.reseller_id ? Number(company.reseller_id) : 0,
    i18n.language,
    sortBy,
    sortOrder
  ) as {
    data?: CompanyListResponse
    isLoading: boolean
    isError: boolean

  }

  // ✅ Handlers
  const handleSearch = useCallback((value: string) => {
    setSearchQuery(value)
    setPage(1)
  }, [])
  // Handle add reseller
  const handleAddCompany = useCallback(() => {
    navigate({ to: `/${identifier}/company/add` })
  }, [identifier, navigate])


  // ✅ Columns
  const companyColumns = useMemo(
    () => getCompanyColumns({ isReseller, t }),
    [isReseller, t]
  )

  // ✅ Error state
  if (isError) {
    return (
      <Card className="p-6 text-center text-red-600">
        {t("company.errors.load_failed", {
          defaultValue: "Failed to load company data. Please try again later.",
        })}
      </Card>
    )
  }

  // ✅ Conditional rendering
  let content: React.ReactNode
  if (isLoading) {
    content = <CompanyTableSkeleton />
  } else if (!companies?.data?.length) {
    content = (
      <div className="p-8 text-center text-gray-500 border-t">
        {t("company.empty", { defaultValue: "No companies found." })}
      </div>
    )
  } else {
    content = (
      <CommonTable
        columns={companyColumns}
        data={companies.data}
        disableRowClick
        sorting={sorting}
        onSortingChange={setSorting}
      />
    )
  }

  return (
    <>
      <Card className="w-full rounded-none shadow-none border-none bg-white py-0 pt-1">
        <CardContent className="p-0">
          {/* 🔹 Toolbar — only search (no add button) */}
          <CompanyTableToolbar
            onSearch={handleSearch}
            searchQuery={searchQuery}
            onAddCompany={handleAddCompany}
          />
          {content}
        </CardContent>
      </Card>
      {/* 🔹 Pagination */}
      {companies?.meta && companies.data.length > 0 && (
        <Pagination
          page={companies.meta.current_page}
          total={companies.meta.total}
          pageSize={companies.meta.per_page}
          lastSize={companies.meta.last_page}
          onPageChange={setPage}
        />
      )}
    </>
  )
}

export default React.memo(CompanyListView)
