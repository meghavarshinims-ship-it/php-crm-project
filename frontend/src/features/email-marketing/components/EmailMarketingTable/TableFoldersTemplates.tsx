"use client"

import React, { useState, useCallback, useMemo } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import Pagination from "@/components/pagination/pagination"
import { getDocumentColumns, DocumentFolderItem } from "./EmailFolderColumns"
import TableFolderToolbar from "./TableFolderToolbar"
import { useEmailFolders, useDeleteEmailFolder, useEmailFolderById } from "../../hooks/useEmailTemplates"
import EditFolderDialog from "./EditFolderDialog"

const DocumentListView: React.FC = () => {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [openEdit, setOpenEdit] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const { data, isLoading, isError } = useEmailFolders(page, search)
  const { mutate: deleteFolder } = useDeleteEmailFolder()

  const { data: folderData } = useEmailFolderById(selectedId!, !!selectedId && openEdit)

  const handleSearch = useCallback((query: string) => {
    setSearch(query.toLowerCase())
    setPage(1)
  }, [])

  const handleAdd = () => {
    alert("Add new email template")
  }

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this folder?")) {
      deleteFolder(id)
    }
  }

  const handleEdit = (id: number) => {
    setSelectedId(id)
    setOpenEdit(true)
  }

  const templates = data?.data || []
  const total = templates.length
  const perPage = templates.length
  const lastPage = 1

  const documentColumns = useMemo(
    () => getDocumentColumns(handleDelete, handleEdit) as ColumnDef<DocumentFolderItem, any>[],
    []
  )

  return (
    <>
      <TableFolderToolbar search={search} onSearch={handleSearch} onAdd={handleAdd} />

      {isLoading ? (
        <div className="p-6">
          <Skeleton className="h-40 w-full" />
        </div>
      ) : isError ? (
        <Card className="ml-3 mr-4 mt-3">
          <p className="py-6 text-center text-red-500">
            Failed to load email templates. Please try again.
          </p>
        </Card>
      ) : templates.length === 0 ? (
        <Card className="ml-3 mr-4 mt-3">
          <p className="py-6 text-center text-gray-500">No email templates found</p>
        </Card>
      ) : (
        <div className="pl-0 lg:pl-3 pr-0 md:pr-4 pt-3">
          <CommonTable columns={documentColumns} data={templates} disableRowClick />
        </div>
      )}

      {templates.length > 0 && (
        <div className="pb-3">
          <Pagination
            page={page}
            total={total}
            pageSize={perPage}
            lastSize={lastPage}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* ✅ Edit dialog */}
      <EditFolderDialog open={openEdit} onClose={() => setOpenEdit(false)} folder={folderData} />
    </>
  )
}

export default DocumentListView
