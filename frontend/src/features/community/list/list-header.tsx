import { useState, useEffect } from 'react'
import { useParams, useNavigate } from '@tanstack/react-router'
import { PlusCircle, Search } from 'lucide-react'
import { getSalesAgent } from '@/api/Community'
import { getAllCommunityRegions } from '@/api/Community'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { SingleSelectDropdown } from '@/components/common-table/selectDropDown/SingleSelectDropdown'
import { useListStatus } from '../hooks/useListStatus'

type CommunityListHeaderProps = {
  search?: string
  setSearch?: (search: string) => void
  status?: string
  setStatus?: (status: string) => void
  setStatusAI?: (AI: string) => void
  onExport?: () => void
  setPage?: (page: number) => void
  region?: string
  setRegion?: (region: string) => void
  agent?: string
  setAgent?: (agent: string) => void
}
interface Option {
  value: string
  label: string
}

type OptionStatus = {
  value: string | number | null
  label: string
}

export default function CommunityListHeader({
  search,
  setSearch,
  setStatus,
  setStatusAI,
  onExport,
  setPage,
  agent,
  setAgent,
  setRegion
}: CommunityListHeaderProps) {
  const handleSearchChange = (value: string) => {
    setSearch?.(value)
    setPage?.(1)
  }

  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  const { data: statusData } = useListStatus()
  const [agents, setAgents] = useState<OptionStatus[]>([])
  const [searchAgent, setAgentSearch] = useState('')
  const [communityRegion, setCommunityRegion] = useState([])

  const fetchAgents = async () => {
    try {
      const data = await getSalesAgent(searchAgent)
      const formattedOptions = [
        { label: 'Select Sales Agent', value: '0' },
        ...data.map((item: any) => ({
          label: `${item.first_name}${item.last_name ? ' ' + item.last_name : ''}`,
          value: String(item.id),
        })),
      ]
      setAgents(formattedOptions)
    } catch (error) {
      console.log(error)
    }
  }
  useEffect(() => {
    fetchAgents()
  }, [searchAgent])

  useEffect(() => {
    getAllCommunityRegions().then((res: any) => {
      
      const formattedRegions = res.map((region: any) => ({
        value: region.id,
        label: region.name,
      }))
      setCommunityRegion(formattedRegions)
    })
  }, [])

  const transformedStatus: Option[] =
    statusData?.data?.map((item) => ({
      value: String(item.id),
      label: item.status,
    })) ?? []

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
              className='h-10 w-full rounded-sm border border-gray-300 pr-4 pl-10 text-sm'
              placeholder='Search Community'
              type='text'
              onChange={(e) => handleSearchChange(e.target.value)}
              value={search}
            />
          </div>

          <div className='space-y-2'>
            <Select 
             value={agent}
              onValueChange={(val) => {
                
                setAgent?.(val === '0' ? '' : String(val));
                setPage?.(1);
              }}
              >
              <SelectTrigger    className='flex h-10 w-[200px] justify-between border-[1.5px] border-gray-300 font-normal'
          style={{ borderRadius: '5px',height: '40px' }}>
                <SelectValue placeholder='Select Sales Agent' />
              </SelectTrigger>
              <SelectContent>
                <div className='p-2'>
                  <Input
                    placeholder='Search Agents...'
                    value={searchAgent}
                    onChange={(e) => setAgentSearch(e.target.value)}
                    className='mb-2 w-full'
                  />
                </div>

                {agents.map((option) => (
                  <SelectItem key={option.value} value={String(option.value)}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <SingleSelectDropdown
            label='Region'
            placeholder='Region'
            options={communityRegion}
            onChange={(opt) => {
              setRegion?.(opt?.value == null ? '' : String(opt.value));
              setPage?.(1);
            }}
            clearTrigger={true}
          />

          <SingleSelectDropdown
            label='Community Status'
            placeholder='Community Status'
            options={transformedStatus}
            onChange={(opt) => {
              setStatus?.(opt?.value == null ? '' : String(opt?.value))
              setPage?.(1)
            }}
            clearTrigger={true}
          />

          <SingleSelectDropdown
            label='Status'
            placeholder='Status'
            options={[
              { label: 'Active', value: '1' },
              { label: 'Inactive', value: '0' },
            ]}
            onChange={(opt) => {
              setStatusAI?.(opt?.value == null ? '' : String(opt?.value))
              setPage?.(1)
            }}
            clearTrigger={true}
          />
        </div>

        {/* Right Controls */}
        <div className='flex items-center gap-2'>
          {/* Circular Button - Primary */}
          <Button
            onClick={() => navigate({ to: `/${identifier}/community/add` })}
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
