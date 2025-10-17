import { useState } from 'react'
import { DialogClose } from '@radix-ui/react-dialog'
import { useNavigate, useParams } from '@tanstack/react-router'
import { ColumnDef } from '@tanstack/react-table'
import { HomeDesign } from '@/types/homedesign'
import { EllipsisVertical, Loader2, Trash2 } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import EditIcon from '@/assets/Employee/EditIcon.svg'
import { deleteHomeDesign } from '@/api/HomeDesign'
import { formatFloatValue } from '@/utils/numberFormat'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'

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

export const getHomeColumns = ({
  onDeleteSuccess,
}: {
  onDeleteSuccess?: (id: number) => void
}): ColumnDef<HomeDesign, any>[] => [
  {
    accessorKey: 'name',
    header: () => (
      <div className='ml-2 w-[140px] pl-4 font-semibold'>Home Designs</div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>{row.original.name}</div>
    ),
  },
  
  {
    accessorKey: 'Sq feet',
    header: () => (
      <div className='ml-2 w-[60px] pl-4 font-semibold'>Sq feet</div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>
        {formatFloatValue(row.original.square_footage) || ' - '}
      </div>
    ),
  },

  {
    accessorKey: 'bedroom',
    header: () => (
      <div className='ml-2 w-[60px] pl-4 font-semibold'>Beds</div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>
        {`${formatFloatValue(row.original.number_of_bedrooms) || ' - '}`}
      </div>
    ),
  },
  {
    accessorKey: 'bathroom',
    header: () => (
      <div className='ml-2 w-[60px] pl-4 font-semibold'>Baths</div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>
        {`${formatFloatValue(row.original.number_of_bathrooms) || ' - '}`}
      </div>
    ),
  },

    {
    accessorKey: 'garages',
    header: () => (
      <div className='ml-2 w-[90px] pl-4 font-semibold'>Garages</div>
    ),
    cell: ({ row }) => (
      <div className='ml-2 pl-4 font-medium'>
        {`${formatFloatValue(row.original.garage_capacity) || ' - '}`}
      </div>
    ),
  },

  /*  {
    accessorKey: 'community',
    header: () => <div className='w-[140px] font-semibold'>Community</div>,
    cell: ({ row }) => {
      const communities = row.original.communities
      const communityText =
        communities && communities.length > 0
          ? communities.map((c) => c.name).join(', ')
          : 'N/A'
      return <div>{communityText}</div>
    },
  }, 
   {
    accessorKey: 'series',
    header: () => <div className='w-[80px] font-semibold'>Series</div>,
    cell: ({ row }) => (
      <div>{row.original.homeDesignSeries?.title || 'N/A'}</div>
    ),
  },*/
  {
    accessorKey: 'story',
    header: () => <div className='w-[80px] font-semibold'>Stories</div>,
    cell: ({ row }) => (
      <div>{row.original.homeDesignStory?.title || 'N/A'}</div>
    ),
  },
  {
    accessorKey: 'status',
    header: () => <div className='w-[100px] font-semibold'>Status</div>,
    cell: ({ row }) => {
      const statusText = row.original.status?.name || 'N/A'
      const lowerStatus = statusText.toLowerCase()

      let badgeClass = 'bg-gray-200 text-gray-600' // default style
      if (lowerStatus === 'active') {
        badgeClass = 'bg-[#E3F8EA] text-[#2AAE6C]'
      } else if (lowerStatus === 'inactive') {
        badgeClass = 'bg-[#FDE9EA] text-[#ED4C5C]'
      }

      return (
        <div
          className={`inline-block rounded-sm px-2 py-1 text-xs font-semibold ${badgeClass}`}
        >
          {statusText}
        </div>
      )
    },
  },
  {
    id: 'action',
    header: () => <div className='font-semibold'>Action</div>,
    cell: ({ row }) => {


      const { user, company } = useAuth();
      const isHomeBuilder = company?.crm_type == "homeBuilder";
      const isPermissionEdit =  user?.permissions?.includes('home_builders.home_designs.edit');
      const isPermissionDelete =  user?.permissions?.includes('home_builders.home_designs.delete');
    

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
          const data = await deleteHomeDesign(homedesign.id)
          if (data?.message && data.message.includes('No query results')) {
            throw new Error('No query results')
          }
          onDeleteSuccess?.(homedesign.id)
          toast.success('Home design deleted successfully', { duration: 3000 })
        } catch (error: any) {
          toast.error('Failed to delete!', { duration: 3000 })
          console.error('Delete failed', error)
        } finally {
          setLoading(false)
          setDialogOpen(false)
          setPopoverOpen(false)
        }
      }
      // Handle delete button click - keep popover open until dialog is fully handled
      const onDeleteClick = () => {
        setDialogOpen(true)
        // Don't close popover immediately - let the dialog handle the flow
      }
      return (
        isHomeBuilder && (isPermissionEdit || isPermissionDelete) ?  (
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
               { isHomeBuilder && isPermissionEdit && ( <button
                  className='flex h-full cursor-pointer items-center gap-2 px-4 py-2 text-sm font-semibold text-[#64748B] hover:bg-[#F3F4F8]'
                  onClick={onEdit}
                >
                  <img src={EditIcon} alt='editIcon' />
                  Edit
                </button> )}
                { isHomeBuilder && isPermissionDelete && (<button
                  className='flex cursor-pointer items-center gap-2 px-4 py-2 text-sm font-semibold text-[#64748B] hover:bg-[#F3F4F8]'
                  onClick={onDeleteClick}
                >
                  <Trash2 className='h-5 w-5' />
                  Delete
                </button>)}
              </div>
            </PopoverContent>
          </Popover>
          {/* Move Dialog outside of PopoverContent but keep it in the same component */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className='sm:max-w-[425px]'>
              <DialogHeader>
                <DialogTitle>Are you sure ?</DialogTitle>
                <DialogDescription>
                 You want to delete this home design. This action cannot be undone.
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
        </div>) :'-'
      )
    },
  },
]
