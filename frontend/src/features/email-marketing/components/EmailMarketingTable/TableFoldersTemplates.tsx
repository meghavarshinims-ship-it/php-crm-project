"use client"

import React, { useState, useCallback, useMemo } from "react"
import { useNavigate } from "@tanstack/react-router"
import { useParams } from "@tanstack/react-router"
// import { ColumnDef } from "@tanstack/react-table"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CommonTable } from "@/components/common-table/CommonTable"
import Pagination from "@/components/pagination/pagination"
import { getDocumentColumns, DocumentFolderItem } from "./EmailFolderColumns"
import TableFolderToolbar from "./TableFolderToolbar"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useEmailFolders, useDeleteEmailFolder, useEmailFolderById } from "../../hooks/useEmailTemplates"
import EditFolderDialog from "./EditFolderDialog"
import { useTranslation } from "react-i18next"

const DocumentListView: React.FC = () => {
  const navigate = useNavigate()
  const { t } = useTranslation()

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10) // ✅ Added page size state
  const [search, setSearch] = useState("")
  const [openEdit, setOpenEdit] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)

  // 🧩 Delete dialog states
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false)
  const [selectedFolder, setSelectedFolder] = useState<DocumentFolderItem | null>(null)
  const { i18n } = useTranslation();
  const { data, isLoading, isError, isFetching } = useEmailFolders(page, search, i18n.language, pageSize) // ✅ Pass pageSize
  const { mutate: deleteFolder, isPending } = useDeleteEmailFolder()
  const { data: folderData } = useEmailFolderById(selectedId!, !!selectedId && openEdit)

  const { identifier } = useParams({ strict: false })

  const handleSearch = useCallback((query: string) => {
    setSearch(query.toLowerCase())
    setPage(1)
  }, [])

  // ... (handlers remain the same)

  const handleAdd = () => {
    alert("Add new email template")
  }

  // 🧩 Row click → Navigate to folder templates
  const handleRowClick = (folder: DocumentFolderItem) => {
    navigate({ to: `/${identifier}/email-marketing/folder/${folder.id}` }) // ✅ Go to templates inside folder
  }

  // 🧩 Open delete confirmation dialog
  const handleDelete = (id: number) => {
    const folder = data?.data.find((item) => item.id === id)
    if (folder) {
      setSelectedFolder(folder)
      setOpenDeleteDialog(true)
    }
  }

  // 🧩 Confirm delete
  const confirmDelete = () => {
    if (selectedFolder) {
      deleteFolder(selectedFolder.id, {
        onSuccess: () => {
          setOpenDeleteDialog(false)
          setSelectedFolder(null)
        },
      })
    }
  }

  const handleEdit = (id: number) => {
    setSelectedId(id)
    setOpenEdit(true)
  }

  const templates = data?.data || []
  const total = data?.meta?.total || 0 // ✅ Use meta
  const perPage = data?.meta?.per_page || pageSize // ✅ Use meta or state
  const lastPage = data?.meta?.last_page || 1 // ✅ Use meta

  const documentColumns = useMemo(
    () => getDocumentColumns(handleDelete, handleEdit),
    [data] // ✅ re-memoize when data changes
  )

  function EmailFolderTableSkeleton() {
    return (
      <div className="divide-y">
        {[...Array(3)].map((_, row) => (
          <div key={row} className="grid grid-cols-6 gap-4 px-6 py-4">
            {[...Array(3)].map((_, col) => (
              <Skeleton key={col} className="h-4 w-24" />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <TableFolderToolbar search={search} onSearch={handleSearch} onAdd={handleAdd} />

      {isLoading || isFetching ? (
        <div className="pl-0 lg:pl-3 pr-0 md:pr-4 mt-3">
          <div className="border rounded-md">
            <div className="bg-[#F3F4F8] h-[50px] border-b">
              <div className="grid grid-cols-6 gap-4 px-6 py-3">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="h-4 w-20" />
                ))}
              </div>
            </div>
            <EmailFolderTableSkeleton />
          </div>
        </div>
      ) : isError ? (
        <Card className="ml-3 mr-4 mt-3">
          <p className="py-6 text-center text-gray-500">
            {t("email_template.failed_to_load")}
          </p>
        </Card>
      ) : (
        <div className="pl-0 lg:pl-3 pr-0 md:pr-4 pt-3 mb-0">
          <CommonTable
            columns={documentColumns}
            data={templates}
            onRowClick={handleRowClick}
            emptyState={
              <p className="text-center text-gray-500 py-6 text-[15px]">
                {t("email_template.no_folder_found")}
              </p>
            }
          />
        </div>
      )}

      {templates.length > 0 && (
        <div className="pb-4 pr-3">
          <Pagination
            page={page}
            total={total}
            pageSize={perPage}
            lastSize={lastPage}
            onPageChange={setPage}
            onPageSizeChange={(newSize) => { // ✅ Handle page size change
              setPageSize(newSize);
              setPage(1);
            }}
          />
        </div>
      )}

      {/* ... (dialogs) */}
      <EditFolderDialog open={openEdit} onClose={() => setOpenEdit(false)} folder={folderData} />

      {/* ✅ Delete Confirmation Dialog */}
      <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete Folder</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>{selectedFolder?.name}</strong>?
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button
                variant="outline"
                onClick={() => setOpenDeleteDialog(false)}
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              onClick={confirmDelete}
              disabled={isPending}
              variant="destructive"
            >
              {isPending ? "Deleting..." : "Yes, Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default DocumentListView
