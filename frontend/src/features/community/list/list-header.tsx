import { PlusCircle, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useListStatus } from '../hooks/useListStatus'
import { useParams,useNavigate } from '@tanstack/react-router'

type CommunityListHeaderProps = {
  search?: string
  setSearch?: (search: string) => void
  status?: string
  setStatus?: (status: string) => void
 // onAdd?: () => void
  onExport?: () => void
}

export default function CommunityListHeader({
  search,
  setSearch,
  status,
  setStatus,
 // onAdd,
  onExport,
}: CommunityListHeaderProps) {

   const navigate = useNavigate()
   const { identifier } = useParams({ strict: false })

  const { data: statusData } = useListStatus()
  return (
    <div className='flex items-center gap-3'>
      {/* Left Controls */}
      <div className='flex flex-1 items-center gap-3'>
        {/* Search Input */}
        <div className='relative w-72'>
          <span className='absolute top-1/2 left-3 -translate-y-1/2 text-gray-400'>
            {/* Search Icon */}
            <Search className='h-4 w-4' />
          </span>
          <Input
            className='rounded-lg border-gray-200 py-2 pr-4 pl-10'
            placeholder='Search Homes'
            type='text'
            onChange={(e) => setSearch?.(e.target.value)}
            value={search}
          />
        </div>

        {/* Status Dropdown */}
        <Select onValueChange={setStatus} value={status}>
          <SelectTrigger className='w-[180px]'>
            <SelectValue placeholder='Select a status' />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {statusData?.data?.map((status) => (
                <SelectItem key={status.id} value={status.id?.toString()}>
                  {status.status}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {/* Right Controls */}
      <div className='flex items-center gap-2'>
        {/* Circular Button - Primary */}
        <Button onClick = {() =>  navigate({ to: `/${identifier}/community/add` }) }
          size='icon'
          className='rounded-lg bg-[#5f3cff] text-white hover:bg-[#5f3cff]/90'
          //onClick={onAdd}
        >
          {/* Plus icon in a circle */}
          <PlusCircle className='h-5 w-5' />
        </Button>
        {/* Upload Icon Button */}
        <Button
          onClick={onExport}
          size='icon'
          variant='outline'
          className='rounded-lg'
        >
          {/* Upload Icon */}
          <svg
            width='22'
            height='22'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
            viewBox='0 0 24 24'
          >
            <path d='M12 16V8M8 12l4-4 4 4' />
            <rect x='4' y='16' width='16' height='4' rx='2' />
          </svg>
        </Button>
      </div>
    </div>
  )
}
