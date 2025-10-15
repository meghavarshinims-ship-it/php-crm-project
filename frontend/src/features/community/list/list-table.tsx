import { useParams, useRouter } from '@tanstack/react-router'
import { MoreVertical, Trash2 } from 'lucide-react'
import EditIcon from '@/assets/Employee/EditIcon.svg'
import { toast } from '@/lib/toast-utils'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import useDeleteCommunity from '../hooks/useDeleteCommunity'
import { useState } from 'react'

export type Community = {
  id: string | number
  name: string
  price: string
  status_c: number
  city: string
  salesAgent: string
  phone:string
}

type TableProps = {
  communities: Community[]
  setPage?: (page: number) => void
}

const statusColors: Record<string, string> = {
  Released: 'bg-green-100 text-green-700',
  'Coming soon': 'bg-yellow-100 text-yellow-700',
  Development: 'bg-blue-100 text-blue-700',
  Completed: 'bg-purple-100 text-purple-700',
}

interface DeleteDialogProps {
  id: number
  setPage?: (page: number) => void
  children?: React.ReactNode
}

export const DeleteDialog: React.FC<DeleteDialogProps> = ({
  id,
  setPage,
  children,
}) => {

   const [loading, setLoading] = useState(false)
    const [open, setOpen] = useState(false);  

  const deleteMutation = useDeleteCommunity()

  const handleDelete = async () => {
    try {
       setLoading(true)
      if (setPage) setPage(1)
      // Use mutateAsync for async/await
      await deleteMutation.mutateAsync(id)
      toast.success('Community deleted successfully!', { duration: 3000 })
    } catch (error) {
      toast.error('Failed to delete community')
    } finally {
       setLoading(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        {children ?? <button className='btn btn-red'>Delete</button>}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. It permanently deletes this community.
 
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
           <Button
              variant="destructive"
              disabled={loading}
              onClick={handleDelete}
              className="flex items-center gap-2"
            >
              {loading ? (
                <>
          
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default function CommunityListTable({
  communities,
  setPage,
}: TableProps) {
  const router = useRouter()
  const { identifier } = useParams({
    from: '/$identifier/_authenticated/community/',
  })


  return (
    <div className='rounded-lg border border-gray-200 bg-white shadow-sm overflow-auto'>
      <table className='w-full border-collapse'>
        <thead>
          <tr className='bg-gray-100'>
            <th className='px-6 py-4 text-left font-semibold whitespace-nowrap'>
              Community Name
            </th>
            <th className='px-6 py-4 text-left font-semibold whitespace-nowrap'>Contact Number</th>
            <th className='px-6 py-4 text-left font-semibold whitespace-nowrap'>City</th>
            <th className='px-6 py-4 text-left font-semibold whitespace-nowrap'>Price</th>
            <th className='px-6 py-4 text-left font-semibold whitespace-nowrap'>Sales Agent</th>
        
            <th className='px-6 py-4 text-left font-semibold whitespace-nowrap'>Status</th>
            <th className='px-6 py-4 text-left font-semibold whitespace-nowrap'>Action</th>
          </tr>
        </thead>
        <tbody>
          {communities?.map((c) => (
            <tr key={c.name} className='group h-[50px] hover:bg-[#E7EBF5] transition-colors duration-150'>
              <td className='px-6 py-4'>{c.name}</td>
               <td className='px-6 py-4'>{c.phone}</td>
              <td className='px-6 py-4'>{c.city}</td>
              <td className='px-6 py-4'>
                {c.price
                  ? new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                      minimumFractionDigits: 2,
                    }).format(Number(c.price))
                  : ''}
              </td>
              <td className='px-6 py-4'>{c.salesAgent}</td>
          
              <td className='px-6 py-4'>
                <div
                  className={`inline-block rounded-sm px-2 py-1 text-xs font-semibold ${
                    c.status_c == 1
                      ? 'bg-[#E3F8EA] text-[#2AAE6C]'
                      : 'bg-[#FDE9EA] text-[#ED4C5C]'
                  }`}
                >
                  {c.status_c == 1 ? 'Active' : 'Inactive'}
                </div>
              </td>
              <td className='px-6 py-4'>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant='ghost' size='icon'>
                      <MoreVertical size={18} />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className='w-32 p-0'>
                    <div className=''>
                      <Button
                        variant='ghost'
                        className='w-full justify-start px-2 py-2 text-sm text-[#64748B]'
                        onClick={() => {
                          router.navigate({
                            to: '/$identifier/community/$id',
                            params: {
                              identifier,
                              id: c.id?.toString(),
                            },
                          })
                        }}
                      >
                        {' '}
                        <img src={EditIcon} alt='editIcon' />
                        Edit
                      </Button>

                      <DeleteDialog id={Number(c.id)} setPage={setPage}>
                        <Button
                          variant='ghost'
                          className='w-full justify-start px-4 py-2 text-sm text-[#64748B]'
                          onClick={() => {}}
                        >
                          {' '}
                          <Trash2 className='h-5 w-5 fill-transparent stroke-[#000]' />
                          Delete
                        </Button>
                      </DeleteDialog>
                    </div>
                  </PopoverContent>
                </Popover>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

type StatusBadgeProps = {
  status: string
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const colorClass = statusColors[status] || 'bg-gray-100 text-gray-700' // fallback

  return (
    <span
      className={`mx-w-[140px] inline-block w-[138px] rounded-sm px-2 py-1 text-center text-xs font-semibold ${colorClass}`}
    >
      {status}
    </span>
  )
}
