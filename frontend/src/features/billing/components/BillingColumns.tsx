import { useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { FileX, MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { toast } from '@/lib/toast-utils'

export interface Billing {
  id: number
  client: string
  type: string
  frequency: string
  createdDate: string
  billDate: string
  dueDays: number
  amount: string
  resellerName: string
  package: string
  userCount: number
}

export const getBillingColumns = (
  onDelete?: (id: number) => void
): ColumnDef<Billing, any>[] => [
  {
    accessorKey: 'id',
    header: () => <div className="w-[80px] font-semibold text-center">S.No</div>,
    cell: ({ row }) => <div className="text-center">{row.original.id}</div>,
  },
  {
    accessorKey: 'client',
    header: () => <div className="w-[200px] font-semibold">Client</div>,
    cell: ({ row }) => (
      <div className="font-medium text-gray-700">{row.original.client}</div>
    ),
  },
  {
    accessorKey: 'type',
    header: () => <div className="w-[120px] font-semibold">Type</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.type}</div>,
  },
  {
    accessorKey: 'frequency',
    header: () => <div className="w-[120px] font-semibold">Frequency</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.frequency}</div>,
  },
  {
    accessorKey: 'createdDate',
    header: () => <div className="w-[100px] font-semibold">Created Date</div>,
    cell: ({ row }) => (
      <div className="text-gray-600">{row.original.createdDate}</div>
    ),
  },
  {
    accessorKey: 'billDate',
    header: () => <div className="w-[100px] font-semibold">Bill Date</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.billDate}</div>,
  },
  {
    accessorKey: 'dueDays',
    header: () => <div className="w-[80px] font-semibold">Due Days</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.dueDays}</div>,
  },
  {
    accessorKey: 'amount',
    header: () => <div className="w-[90px] font-semibold">Amount</div>,
    cell: ({ row }) => (
      <div className="font-semibold text-gray-800">{row.original.amount}</div>
    ),
  },
  {
    id: 'action',
    header: () => <div className="font-semibold text-center">Action</div>,
    cell: ({ row }) => {
      const company = row.original
      const [openDialog, setOpenDialog] = useState(false)
      const [blockDialog, setBlockDialog] = useState(false)
      const [loading, setLoading] = useState(false)

      const confirmDelete = async () => {
        setLoading(true)
        setTimeout(() => {
          onDelete?.(company.id)
          toast.success('Billing deleted successfully', { duration: 3000 })
          setLoading(false)
          setOpenDialog(false)
        }, 800)
      }

      const confirmBlock = async () => {
        setLoading(true)
        setTimeout(() => {
          toast.success(`Stopped invoice generation for ${company.client}`, {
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

            <PopoverContent className="w-[250px] h-auto p-0 right-0 absolute">
              <div className="flex flex-col">
                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={(event) => {
                    event.stopPropagation()
                    toast.info(`Edit ${company.client}`, { duration: 2000 })
                  }}
                >
                  <Pencil className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground font-bold text-start">
                    Edit
                  </span>
                </div>

                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={(event) => {
                    event.stopPropagation()
                    setOpenDialog(true)
                  }}
                >
                  <Trash2 className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground font-bold text-start">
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
                  <FileX className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground font-bold text-start">
                    Stop Generate Invoice
                  </span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Dialog open={openDialog} onOpenChange={setOpenDialog}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Are you sure?</DialogTitle>
                <DialogDescription>
                  You want to delete this billing record. This action cannot be undone.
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
                  {loading ? 'Deleting...' : 'Delete'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={blockDialog} onOpenChange={setBlockDialog}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Stop Invoice Generation?</DialogTitle>
                <DialogDescription>
                  You are about to stop invoice generation for {company.client}.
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
                  {loading ? 'Processing...' : 'Confirm'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )
    },
  },
]
