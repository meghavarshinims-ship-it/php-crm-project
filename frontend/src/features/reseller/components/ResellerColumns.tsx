import type { ColumnDef } from '@tanstack/react-table'
import { MoreVertical, Pencil, Trash2, UserCog, Mail, Ban } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog'
import { useState } from 'react'
import { toast } from '@/lib/toast-utils'

export interface Reseller {
  id: number
  resellerName: string
  companyCount: number
  email: string
  mobile: string
  status: string
}

export const getResellerColumns = (
  onDelete?: (id: number) => Promise<void> | void
): ColumnDef<Reseller, any>[] => [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
        className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
        className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
      />
    ),
    enableSorting: false,
    enableHiding: false,
    size: 40,
  },
  {
    accessorKey: 'resellerName',
    header: () => <div className="font-semibold">Reseller Name</div>,
    cell: ({ row }) => <div className="font-medium text-gray-700">{row.original.resellerName}</div>,
  },
  {
    accessorKey: 'companyCount',
    header: () => <div className="font-semibold">No. of Companies</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.companyCount}</div>,
  },
  {
    accessorKey: 'email',
    header: () => <div className="font-semibold">Email</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.email}</div>,
  },
  {
    accessorKey: 'mobile',
    header: () => <div className="font-semibold">Mobile Number</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.mobile}</div>,
  },
  {
    accessorKey: 'status',
    header: () => <div className="font-semibold">Status</div>,
    cell: ({ row }) => (
      <span
        className={`px-3 py-1 rounded-full text-sm font-semibold ${
          row.original.status === 'Active'
            ? 'bg-green-100 text-green-700'
            : 'bg-red-100 text-red-700'
        }`}
      >
        {row.original.status}
      </span>
    ),
  },
  {
    id: 'action',
    header: () => <div className="font-semibold text-center">Action</div>,
    cell: ({ row }) => {
      const reseller = row.original
      const [dialogOpen, setDialogOpen] = useState(false)
      const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false)
      const [loading, setLoading] = useState(false)
      const [deactivateLoading, setDeactivateLoading] = useState(false)

      const handleDelete = async () => {
        try {
          setLoading(true)
          await onDelete?.(reseller.id)
          toast.success('Reseller deleted successfully', { duration: 3000 })
        } catch {
          toast.error('Failed to delete reseller')
        } finally {
          setLoading(false)
          setDialogOpen(false)
        }
      }

      const handleDeactivate = async () => {
        try {
          setDeactivateLoading(true)
          // here you can add API call if needed
          toast.warning(`${reseller.resellerName} has been deactivated`, { duration: 3000 })
        } catch {
          toast.error('Failed to deactivate reseller')
        } finally {
          setDeactivateLoading(false)
          setDeactivateDialogOpen(false)
        }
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
                    toast.info(`Edit ${reseller.resellerName}`)
                  }}
                >
                  <Pencil className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground font-bold text-start">Edit</span>
                </div>

                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={(event) => {
                    event.stopPropagation()
                    setDeactivateDialogOpen(true)
                  }}
                >
                  <Ban className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground font-bold text-start">
                    Deactivate
                  </span>
                </div>

                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={(event) => {
                    event.stopPropagation()
                    toast.info(`Manage user access for ${reseller.resellerName}`)
                  }}
                >
                  <UserCog className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground font-bold text-start">
                    User Access
                  </span>
                </div>

                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={(event) => {
                    event.stopPropagation()
                    toast.success(`Welcome mail sent to ${reseller.email}`)
                  }}
                >
                  <Mail className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground font-bold text-start">
                    Send Welcome Mail
                  </span>
                </div>

                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4 text-red-600"
                  onClick={(event) => {
                    event.stopPropagation()
                    setDialogOpen(true)
                  }}
                >
                  <Trash2 className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground font-bold">Delete</span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* Delete Confirmation Dialog */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Are you sure?</DialogTitle>
                <DialogDescription>
                  You want to delete this reseller. This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={loading}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={loading}
                >
                  {loading ? 'Deleting...' : 'Delete'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Deactivate Confirmation Dialog */}
          <Dialog open={deactivateDialogOpen} onOpenChange={setDeactivateDialogOpen}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Deactivate Reseller</DialogTitle>
                <DialogDescription>
                  Are you sure you want to deactivate {reseller.resellerName}? They will lose access until reactivated.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={deactivateLoading}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={handleDeactivate}
                  disabled={deactivateLoading}
                >
                  {deactivateLoading ? 'Deactivating...' : 'Deactivate'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )
    },
  },
]
