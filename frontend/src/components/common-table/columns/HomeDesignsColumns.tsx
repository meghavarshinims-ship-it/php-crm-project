import { useState, useEffect } from 'react'
import { DialogClose } from '@radix-ui/react-dialog'
import { useNavigate, useParams } from '@tanstack/react-router'
import { ColumnDef } from '@tanstack/react-table'
import { EllipsisVertical, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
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

type HomeDesigns = {
  id: string
  HomeDesignName: string
  community: string
  homeDesign: string
  status: string
}

export const getHomeColumns = ({
  onDeleteSuccess,
}: {
  onDeleteSuccess?: (id: string) => void
}): ColumnDef<HomeDesigns, any>[] => [
  {
    accessorKey: 'HomeDesignName',
    header: () => (
      <div className='ml-2 w-[160px] pl-4 font-semibold'>Home Designs</div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>{row.original.HomeDesignName}</div>
    ),
  },
  {
    accessorKey: 'community',
    header: () => <div className='w-[140px] font-semibold'>Community</div>,
    cell: ({ row }) => <div>{row.original.community}</div>,
  },
  {
    accessorKey: 'homeDesign',
    header: () => <div className='w-[160px] font-semibold'>Home Design</div>,
    cell: ({ row }) => <div>{row.original.homeDesign}</div>,
  },
  {
    accessorKey: 'status',
    header: () => <div className='w-[100px] font-semibold'>Status</div>,
    cell: ({ row }) => {
      const status = row.original.status ?? 'Unknown'
      const isActive = status.toLowerCase() === 'active'
      return (
        <div
          className={`inline-block rounded-sm px-2 py-1 text-xs font-semibold ${
            isActive
              ? 'bg-[#E3F8EA] text-[#2AAE6C]'
              : 'bg-[#FDE9EA] text-[#ED4C5C]'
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
      const homedesign = row.original
      const { identifier } = useParams({ strict: false })
      const navigate = useNavigate()
      const [popoverOpen, setPopoverOpen] = useState(false)
      const [dialogOpen, setDialogOpen] = useState(false)
      const [loading, setLoading] = useState(false)

      const onEdit = () => {
        setPopoverOpen(false)
        navigate({ to: `/${identifier}/home-designs/edit/${homedesign.id}` })
      }

      const handleDelete = async () => {
        setLoading(true)
        try {
          // TODO: replace with your delete API
          await new Promise((res) => setTimeout(res, 1000))
          onDeleteSuccess?.(homedesign.id)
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
                  onClick={onEdit}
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
                      <DialogTitle>Delete Home Designs</DialogTitle>
                      <DialogDescription>
                        Are you sure you want to delete{' '}
                        <strong>{homedesign.HomeDesignName}</strong>?
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant='outline' disabled={loading}>
                          Cancel
                        </Button>
                      </DialogClose>
                      <Button
                        onClick={handleDelete}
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
