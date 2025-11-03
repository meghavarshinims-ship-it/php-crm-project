"use client"

import React, { useState, useCallback, useMemo } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import Pagination from "@/components/pagination/pagination"
import { getDocumentColumns, DocumentItem } from "./EmailTemplatesColumns"
import TableToolbar from "./TableToolbar"
import { useEmailTemplates } from "../../hooks/useEmailTemplates"


const DocumentListView: React.FC = () => {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
 
  // 🧩 Fetch email templates from backend
  const { data, isLoading, isError } = useEmailTemplates(page, search)

  const handleSearch = useCallback((query: string) => {
    setSearch(query.toLowerCase())
    setPage(1)
  }, [])

  const handleAdd = () => {
    alert("Add new email template")
  }

  // 🧾 Extract data from API response
  const templates = data?.data || []
  const total = data?.meta?.total || 0
  const perPage = data?.meta?.per_page || 10
  const lastPage = data?.meta?.last_page || 1

  // 📊 Columns
  const documentColumns = useMemo(
    () => getDocumentColumns() as ColumnDef<DocumentItem, any>[],
    []
  )

  return (
    <>
      {/* 🔍 Toolbar (Search + Add button) */}
      <TableToolbar search={search} onSearch={handleSearch} onAdd={handleAdd} />

      {/* 🧾 Table */}
      {isLoading ? (
        <div className="p-6">
          <Skeleton className="h-40 w-full" />
        </div>
      ) : isError ? (
        <Card>
          <p className="py-6 text-center text-red-500">
            Failed to load email templates. Please try again.
          </p>
        </Card>
      ) : templates.length === 0 ? (
        <Card className="ml-3 mr-4 mt-3">
          <p className="py-6 text-center text-gray-500">
            No email templates found
          </p>
        </Card>
      ) : (
        <div className="pl-0 lg:pl-3 pr-0 md:pr-4 pt-3">
          <CommonTable columns={documentColumns} data={templates} disableRowClick />
        </div>
      )}

      {/* 📄 Pagination */}
      {templates.length > 0 && (
        <Pagination
          page={page}
          total={total}
          pageSize={perPage}
          lastSize={lastPage}
          onPageChange={setPage}
        />
      )}
    </>
  )
}

export default DocumentListView
