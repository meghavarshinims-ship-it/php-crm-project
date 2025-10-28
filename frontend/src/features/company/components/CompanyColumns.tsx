import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Ban, MoreVertical, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { toast } from "@/lib/toast-utils"

export interface Company {
  id: number
  name: string
  email: string
  contactPerson: string
  address: string
  phone: string
  resellerName: string
  package: string
  userCount: number
}

export const getCompanyColumns = (
  onDelete?: (id: number) => void
): ColumnDef<Company, any>[] => [
  {
    accessorKey: "name",
    header: () => <div className="w-[180px] font-semibold">Company Name</div>,
    cell: ({ row }) => (
      <div className="font-medium text-gray-700">{row.original.name}</div>
    ),
  },
  {
    accessorKey: "email",
    header: () => <div className="w-[200px] font-semibold">Company Email</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.email}</div>,
  },
  {
    accessorKey: "contactPerson",
    header: () => <div className="w-[160px] font-semibold">Contact Person</div>,
    cell: ({ row }) => (
      <div className="text-gray-600">{row.original.contactPerson}</div>
    ),
  },
  {
    accessorKey: "phone",
    header: () => <div className="w-[140px] font-semibold">Mobile Number</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.phone}</div>,
  },
  {
    accessorKey: "resellerName",
    header: () => <div className="w-[160px] font-semibold">Reseller Name</div>,
    cell: ({ row }) => (
      <div className="text-gray-600">{row.original.resellerName}</div>
    ),
  },
  {
    accessorKey: "package",
    header: () => <div className="w-[140px] font-semibold">Package</div>,
    cell: ({ row }) => (
      <div className="text-gray-600">{row.original.package}</div>
    ),
  },
  {
    accessorKey: "userCount",
    header: () => <div className="w-[80px] font-semibold">User Count</div>,
    cell: ({ row }) => (
      <div className="text-gray-600">{row.original.userCount}</div>
    ),
  },
  {
    id: "action",
    header: () => <div className="font-semibold text-center">Action</div>,
    cell: ({ row }) => {
      const company = row.original
      const [deleteDialog, setDeleteDialog] = useState(false)
      const [blockDialog, setBlockDialog] = useState(false)
      const [loading, setLoading] = useState(false)

      const confirmDelete = async () => {
        setLoading(true)
        setTimeout(() => {
          onDelete?.(company.id)
          toast.success("Company deleted successfully", { duration: 3000 })
          setLoading(false)
          setDeleteDialog(false)
        }, 800)
      }

      const confirmBlock = async () => {
        setLoading(true)
        setTimeout(() => {
          toast.success(`${company.name} has been blocked successfully`, {
            duration: 3000,
          })
          setLoading(false)
          setBlockDialog(false)
        }, 800)
      }

      return (
        <>
          <Popover>
            <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button size="icon" variant="ghost">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-[150px] p-0 right-0 absolute">
              <div className="flex flex-col">
                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={(event) => {
                    event.stopPropagation()
                    setDeleteDialog(true)
                  }}
                >
                  <Trash2 className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground font-bold">
                    Delete
                  </span>
                </div>

                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={(event) => {
                    event.stopPropagation()
                    setBlockDialog(true)
                  }}
                >
                  <Ban className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground font-bold">
                    Block
                  </span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Are you sure?</DialogTitle>
                <DialogDescription>
                  You want to delete this company. This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="outline" disabled={loading}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={confirmDelete}
                  disabled={loading}
                >
                  {loading ? "Deleting..." : "Delete"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={blockDialog} onOpenChange={setBlockDialog}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Block Company?</DialogTitle>
                <DialogDescription>
                  You are about to block {company.name}. This will restrict their
                  access immediately.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="outline" disabled={loading}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={confirmBlock}
                  disabled={loading}
                >
                  {loading ? "Blocking..." : "Confirm"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )
    },
  },
]
