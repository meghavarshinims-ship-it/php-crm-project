import { useState, useEffect } from 'react'
import { DialogClose } from '@radix-ui/react-dialog'
import { useNavigate, useParams } from '@tanstack/react-router'
import { ColumnDef } from '@tanstack/react-table'
import { EllipsisVertical, Loader2, Trash2 } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import EditIcon from '@/assets/Employee/EditIcon.svg'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { deleteCommunity } from '@/api/Community'


type CommunityModel = {
  id: string
  communityName: string
  Code: string
  region: string
  price: string
  status: string
}

export const getCommunityColumns = ({
  onDeleteSuccess,
}: {
  onDeleteSuccess?: (id: string) => void
}): ColumnDef<CommunityModel, any>[] => [
  {
    accessorKey: 'communityName',
    header: () => (
      <div className='ml-2 w-[160px] pl-4 font-semibold'>Community Name</div>
    ),

    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>{row.original.communityName}</div>
    ),
  },
  {
    accessorKey: 'Code',
    header: () => <div className='w-[140px] font-semibold'>Code</div>,
    cell: ({ row }) => (
      <div>{row.original.Code ? row.original.Code : 'N/A'}</div>
    ),
  },
  {
      accessorKey: "region",
      header: () => <div className="font-semibold w-[160px]">Region</div>,
      cell: ({ row }) => <div>{row.original.region ? row.original.region : 'N/A' }</div>,
  },
       {
      accessorKey: "price",
      header: () => <div className="font-semibold w-[160px]">Price</div>,
      cell: ({ row }) => <div>{row.original.price ?row.original.price : 'N/A' }</div>,
  },
  {
      accessorKey: "status",
      header: () => <div className="font-semibold w-[100px]">Status</div>,
      cell: ({ row }) => {
          const status = row.original.status ?? "Unknown"
          const isActive = status.toLowerCase() === "active"
          return (
              <div
                  className={`inline-block px-2 py-1 rounded-sm text-xs font-semibold ${isActive
                      ? "bg-[#E3F8EA] text-[#2AAE6C]"
                      : "bg-[#FDE9EA] text-[#ED4C5C]"
                      }`}
              >
                  {status}
              </div>
          )
      },
  },
  {
    id: 'action',
    header: () => <div className='font-semibold'>Action</div>,
    cell: ({ row }) => {
      const model = row.original
      const { identifier } = useParams({ strict: false })
      const navigate = useNavigate()
      const [popoverOpen, setPopoverOpen] = useState(false)
      const [dialogOpen, setDialogOpen] = useState(false)
      const [loading, setLoading] = useState(false)

 

      const onEdit = async (id: number) => {
        try {
          navigate({ to: `/${identifier}/Community-Creations/edit/${id}` })
        } catch (error) {
          console.error(`Error navigating to edit page for ID ${id}:`, error)
        }
      }

      const onDelete = async (id: number) => {
        setLoading(true)
        try {
          // TODO: replace with your delete API
          deleteCommunity(id)
          await new Promise((res) => setTimeout(res, 1000))
          onDeleteSuccess?.(model.id)
          toast.success('Deleted successfully!', { duration: 3000 })
        } catch (error) {
          toast.error('Failed to delete!', { duration: 3000 })
          console.error('Delete failed', error)
        } finally {
          setLoading(false)
          setDialogOpen(false)
          setPopoverOpen(false)
        }
      }

      useEffect(() => {
        if (dialogOpen) setPopoverOpen(true)
        if (!dialogOpen) setPopoverOpen(false)
      }, [dialogOpen])

      return (
        <div className='relative flex w-full items-center'>
          <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
            <PopoverTrigger asChild>
              <Button size='icon' variant='ghost' aria-label='Open action menu'>
                <EllipsisVertical className='h-4 w-4' />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className='absolute right-0 w-[155px] p-0'
              align='end'
            >
              <div className='flex w-full flex-col gap-2'>
                <button
                  className='flex h-full cursor-pointer items-center gap-2 px-4 py-2 text-sm font-semibold text-[#64748B] hover:bg-[#F3F4F8]'
                  //   onClick={onEdit}
                  onClick={() => onEdit(Number(model.id))}
                >
                  <img src={EditIcon} alt='editIcon' />
                  Edit
                </button>
                <button
                  className='flex cursor-pointer items-center gap-2 px-4 py-2 text-sm font-semibold text-[#64748B] hover:bg-[#F3F4F8]'
                  onClick={() => setDialogOpen(true)}
                >
                  <Trash2 className='h-5 w-5' />
                  Delete
                </button>
                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                  <DialogContent className='sm:max-w-[425px]'>
                    <DialogHeader>
                      <DialogTitle>Delete Model</DialogTitle>
                      <DialogDescription>
                        Are you sure you want to delete{' '}
                        <strong>{model.communityName}</strong>?
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant='outline' disabled={loading}>
                          Cancel
                        </Button>
                      </DialogClose>
                      <Button
                      onClick={() => onDelete(Number(model.id))}
                        variant='destructive'
                        disabled={loading}
                      >
                        {loading ? (
                          <>
                            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                            Deleting...
                          </>
                        ) : (
                          'Delete'
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      )
    },
  },
]
