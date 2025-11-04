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

const DocumentListView: React.FC = () => {
  const navigate = useNavigate()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [openEdit, setOpenEdit] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)

  // 🧩 Delete dialog states
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false)
  const [selectedFolder, setSelectedFolder] = useState<DocumentFolderItem | null>(null)

  const { data, isLoading, isError } = useEmailFolders(page, search)
  const { mutate: deleteFolder, isPending } = useDeleteEmailFolder()
  const { data: folderData } = useEmailFolderById(selectedId!, !!selectedId && openEdit)

  const { identifier } = useParams({ strict: false })

  const handleSearch = useCallback((query: string) => {
    setSearch(query.toLowerCase())
    setPage(1)
  }, [])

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
  const total = templates.length
  const perPage = templates.length
  const lastPage = 1

  // const documentColumns = useMemo(
  //   () => getDocumentColumns(handleDelete, handleEdit) as ColumnDef<DocumentFolderItem, any>[],
  //   []
  // )

  const documentColumns = useMemo(
    () => getDocumentColumns(handleDelete, handleEdit),
    [data] // ✅ re-memoize when data changes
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
          <p className="py-6 text-center text-gray-500">No email folder found</p>
        </Card>
      ) : (
        <div className="pl-0 lg:pl-3 pr-0 md:pr-4 pt-3">
          <CommonTable columns={documentColumns} data={templates} onRowClick={handleRowClick} />
        </div>
      )}

      {templates.length > 0 && (
        <div className="pb-4">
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
