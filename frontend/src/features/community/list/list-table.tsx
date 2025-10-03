import { useParams, useRouter } from '@tanstack/react-router'
import { MoreVertical, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import EditIcon from '@/assets/Employee/EditIcon.svg'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'

export type Community = {
  id: string | number
  name: string
  code: string
  region: string | { id: string | number; name: string }
  price: string
  status: string
}

type TableProps = {
  communities: Community[]
}

export default function CommunityListTable({ communities }: TableProps) {
  const router = useRouter()
  const { identifier } = useParams({
    from: '/$identifier/_authenticated/community/',
  })
 
  return (
    <div className='rounded-lg border border-gray-200 bg-white shadow-sm'>
      <table className='w-full border-collapse'>
        <thead>
          <tr className='bg-gray-100'>
            <th className='px-6 py-4 text-left font-semibold'>
              Community Name
            </th>
            <th className='px-6 py-4 text-left font-semibold'>Code</th>
            <th className='px-6 py-4 text-left font-semibold'>Region</th>
            <th className='px-6 py-4 text-left font-semibold'>Price</th>
            <th className='px-6 py-4 text-left font-semibold'>Status</th>
            <th className='px-6 py-4 text-left font-semibold'>Action</th>
          </tr>
        </thead>
        <tbody>
          {communities?.map((c) => (
            <tr key={c.name} className='border-b last:border-b-0'>
              <td className='px-6 py-4'>{c.name}</td>
              <td className='px-6 py-4'>{c.code}</td>
              <td className='px-6 py-4'>{typeof c.region === "string" ? c.region : c.region?.name}</td>
              <td className='px-6 py-4'>{c.price}</td>
              <td className='px-6 py-4'>
                <StatusBadge status={c.status} />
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
                      > <img src={EditIcon} alt='editIcon' />
                        Edit
                      </Button>
                      <Button
                        variant='ghost'
                        className='w-full justify-start px-4 py-2 text-sm text-[#64748B]'
                        onClick={() => {}}
                      > <Trash2 className='h-5 w-5 stroke-[#000] fill-transparent' />
                        Delete
                      </Button>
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

function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={
        status === '0'
          ? 'rounded bg-red-100 px-3 py-1 text-xs font-medium text-red-700'
          : 'rounded bg-green-100 px-3 py-1 text-xs font-medium text-green-700'
      }
    >
      {status}
    </span>
  )
}
