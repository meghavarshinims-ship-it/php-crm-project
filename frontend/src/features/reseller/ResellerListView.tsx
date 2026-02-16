import React, { useCallback, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import ResellerTableToolbar from "./components/ResellerTableToolbar"

import { useNavigate, useParams } from "@tanstack/react-router"
import { getResellerColumns } from "./components/ResellerColumns"
import { useResellers } from "./hooks/useReseller"
import { DataTableNewPagination } from "@/features/contacts/components/ContactTable/TableToolbar/DataTableNewPagination"
import { 
  SortingState, 
  OnChangeFn, 
  useReactTable, 
  getCoreRowModel, 
  getSortedRowModel 
} from "@tanstack/react-table"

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
  const { identifier } = useParams({ strict: false }) as { identifier: string }
  const { t , i18n} = useTranslation()
  // ✅ Pagination & Sorting State
  const [limit, setLimit] = useState(25)
  const [offset, setOffset] = useState(0)
  const [searchQuery, setSearchQuery] = useState("")
  const [cursor, setCursor] = useState<string | null>(null)
  const [sorting, setSorting] = useState<SortingState>([{ id: "created_at", desc: true }])

  const page = Math.floor(offset / limit) + 1;

  // Extract for API
  const sortBy = sorting.length > 0 ? sorting[0].id : "created_at"
  const sortOrder = sorting.length > 0 && sorting[0].desc ? "desc" : "asc"

  // Fetch data using react-query hook
  const { data: resellers, isLoading, isFetching, isError } = useResellers(page, searchQuery, i18n.language, sortBy, sortOrder, limit)

  // Define table columns
  const columns = useMemo(() => getResellerColumns({ setPage: () => {}, t }), [t]) // setPage not needed for delete anymore if we handle it differently, or just pass empty for now

  // Handle add reseller
  const handleAddReseller = useCallback(() => {
    navigate({ to: `/${identifier}/reseller/add` })
  }, [identifier, navigate])

  // Handle search input
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
    setOffset(0)
    setCursor(null)
  }

  // Handle Sorting Change
  const handleSortingChange: OnChangeFn<SortingState> = useCallback(
    (updaterOrValue) => {
      setSorting((old) => {
        const newSorting =
          typeof updaterOrValue === "function"
            ? updaterOrValue(old)
            : updaterOrValue
        return newSorting
      })
      setOffset(0)
      setCursor(null)
    },
    []
  )

  const table = useReactTable({
      data: resellers?.data ?? [],
      columns,
      getCoreRowModel: getCoreRowModel(),
      getSortedRowModel: getSortedRowModel(),
      manualPagination: true,
  })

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
  if (isLoading || isFetching) {
    content = <ResellerTableSkeleton />
  } else {
    content = (
      <CommonTable
        columns={columns}
        data={resellers?.data?? []}
        disableRowClick
        sorting={sorting}
        onSortingChange={handleSortingChange}
        emptyState={
          <div className="p-8 text-center text-gray-500">
            {t("reseller.empty", { defaultValue: "No reseller records found." })}
          </div>
        }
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

      <DataTableNewPagination
        table={table}
        cursor={cursor}
        setCursor={setCursor}
        offset={offset}
        setOffset={setOffset}
        meta={resellers?.meta}
        isLoading={isLoading || isFetching}
        limit={limit}
        setLimit={setLimit}
      />
    </>
  )
}

export default React.memo(ResellerListView)
