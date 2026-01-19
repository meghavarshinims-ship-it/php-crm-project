import { useState, useEffect } from 'react'
import { useParams, useNavigate } from '@tanstack/react-router'
import { PlusCircle, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getSalesAgent } from '@/api/Community'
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
import CommunityExportDailog from './export'
import { useAuth } from '@/context/AuthContext';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
type CommunityListHeaderProps = {
  search?: string
  setSearch?: (search: string) => void
  setStatusAI?: (AI: string) => void
  onExport?: () => void
  setPage?: (page: number) => void
  agent?: string
  statusAI?: string
  setAgent?: (agent: string) => void
}

type OptionStatus = {
  value: string | number | null
  label: string
}

export default function CommunityListHeader({
  search,
  setSearch,
  setStatusAI,
  setPage,
  agent,
  statusAI,
  setAgent,
}: CommunityListHeaderProps) {
  const { t } = useTranslation()

  const handleSearchChange = (value: string) => {
    setSearch?.(value)
    setPage?.(1)
  }

  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })

  const [agents, setAgents] = useState<OptionStatus[]>([])
  const [searchAgent, setAgentSearch] = useState('')
  const [exportDialogOpen, setExportDialogOpen] = useState(false)

  const { user, company } = useAuth();
  const isHomeBuilder = company?.crm_type == "homeBuilder";
  const isPermission =  user?.permissions?.includes('home_builders.community.add');



  const fetchAgents = async () => {
    try {
      const data = await getSalesAgent(searchAgent)
      const formattedOptions = [
        { label: t('community.form.selectSalesAgent'), value: '0' },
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




  return (
    <div className='flex w-full flex-col gap-4 rounded-xl bg-white py-4'>
      <div className='flex w-full flex-col gap-4 sm:flex-row sm:items-center lg:w-auto'>
        {/* Left Controls */}
        <div className='flex flex-1 items-center gap-3 flex-wrap'>
          {/* Search Input */}
          <div className='relative w-full sm:w-72'>
            <span className='absolute top-1/2 left-3 -translate-y-1/2 text-gray-400'>
              {/* Search Icon */}
              <Search className='h-4 w-4' />
            </span>
            <Input
              className='h-10 w-full rounded-sm border border-gray-300 pr-4 pl-10 text-sm'
              placeholder={t('community.searchCommunity')}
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
              <SelectTrigger    className='flex h-10 w-[200px] justify-between border-[1.5px] border-gray-300 font-normal [&[data-placeholder]]:text-black'
          style={{ borderRadius: '5px',height: '40px' }}>
                <SelectValue placeholder={t('community.form.selectSalesAgent')} />
              </SelectTrigger>
              <SelectContent>
                <div className='p-2'>
                  <Input
                    placeholder={t('community.form.searchAgents')}
                    value={searchAgent}
                    onChange={(e) => setAgentSearch(e.target.value)}
                    className='mb-2 w-full'
                  />
                </div>

                {agents.length > 1 ? ( agents.map((option) => (
                    <SelectItem key={option.value} value={String(option.value)}>
                      {option.label}
                    </SelectItem>
                  )) ): (
                    <div className='text-muted-foreground px-4 py-2 text-sm'>
                          {t('common.noDataFound')}
                        </div>
                  )}
              </SelectContent>
            </Select>
          </div>

   
          <SingleSelectDropdown
            label={t('common.status')}
            placeholder={t('common.status')}
            options={[
              { label: t('common.active'), value: '1' },
              { label: t('common.inactive'), value: '0' },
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
            {isHomeBuilder && isPermission && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={() => navigate({ to: `/${identifier}/community/add` })}
                      size='icon'
                      className='rounded-md  text-white '
                    >
                      <PlusCircle className='h-5 w-5' />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side='top' align='center'>
                    <p>{t('community.addCommunity')}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}

            {/* Upload Icon Button */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    onClick={() => setExportDialogOpen(true)}
                    size='icon'
                    variant='outline'
                    className='rounded-md'
                  >
                    <img src='/images/Employee/exportArrow.svg' alt='ExportIcon' />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side='top' align='center'>
                  <p>{t('community.exportCommunities')}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
      </div>
      <CommunityExportDailog open={exportDialogOpen} statusAI={statusAI} search={search} agent={agent} setOpen={setExportDialogOpen} />
    </div>
  )
}
