import { PlusCircle, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useListStatus } from '../hooks/useListStatus'
import { useParams,useNavigate } from '@tanstack/react-router'
import { SingleSelectDropdown } from '@/components/common-table/selectDropDown/SingleSelectDropdown'

type CommunityListHeaderProps = {
  search?: string
  setSearch?: (search: string) => void
  status?: string
  setStatus?: (status: string) => void
 // onAdd?: () => void
  onExport?: () => void
  setPage?: (page: number) => void
}
interface Option {
  value: string;
  label: string;
}


export default function CommunityListHeader({
  search,
  setSearch,
  setStatus,
 // onAdd,
  onExport,
  setPage
}: CommunityListHeaderProps) {

  const handleSearchChange = (value: string) => {
    setSearch?.(value)
    setPage?.(1)
  }



   const navigate = useNavigate()
   const { identifier } = useParams({ strict: false })

  const { data: statusData } = useListStatus()



const transformedStatus: Option[] = statusData?.data?.map(item => ({
  value: String(item.id),
  label: item.status
})) ?? [];



  return (
    <div className='flex w-full flex-col gap-4 rounded-xl bg-white p-4'>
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
            className='pl-10 pr-4 h-10 border border-gray-300 rounded-sm w-full text-sm'
            placeholder='Search Community'
            type='text'
           onChange={(e) => handleSearchChange(e.target.value)}
            value={search}
          />
        </div>

         <SingleSelectDropdown
          label="Status"
          placeholder="Status"
          options={transformedStatus}
          onChange={(opt) => {
            setStatus?.(opt?.value == null ? '' : String(opt?.value))
            setPage?.(1)
          } }
          
          clearTrigger={true}
        />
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
           <img src='/images/Employee/exportArrow.svg' alt='ExportIcon' />
        </Button>
      </div>
    </div>
  </div>
  )
}
