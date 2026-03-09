import React, { useState, useEffect } from 'react'
import { Search } from 'lucide-react'
import { getSalesAgent } from '@/api/Community'
import { useTranslation } from 'react-i18next'
import { getLotStatus } from '@/api/lot'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { SingleSelectDropdown } from '@/components/common-table/selectDropDown/SingleSelectDropdown'
import { OptionHomeDesign } from '../../types'
import LotsDrawer from './LotsDrawer'
import { useAuth } from '@/context/AuthContext'

type Props = {
  filters: Filters
  setFilters: React.Dispatch<React.SetStateAction<Filters>>
  setAddOption: React.Dispatch<React.SetStateAction<number | undefined>>
  setPage: (p: number) => void;
  homeDesigns: OptionHomeDesign[]
}
interface Filters {
  status: string
  buyerName: string
  agent: string
  homeType: string
}

interface OptionLot {
  label: string
  value: string
}

const LotTableToolbar = React.memo(
  ({ filters, setFilters, setAddOption, setPage, homeDesigns }: Props) => {
    const { t } = useTranslation()

    const { user, company } = useAuth();
    const isHomeBuilder = company?.crm_type == "homeBuilder";
    const isPermission = user?.permissions?.includes('home_builders.community.add');


    const [lotStatusOptions, setLotStatusOptions] = useState<OptionLot[]>([])
    const [agents, setAgents] = useState<OptionLot[]>([])
    const [searchAgent, setAgentSearch] = useState('')

    useEffect(() => {
      fetchLotStatus()
    }, [])

    const fetchLotStatus = async () => {
      try {
        const data = await getLotStatus()
        const formattedOptions = data.map((item: any) => ({
          label: item.name,
          value: String(item.id),
        }))

        setLotStatusOptions(formattedOptions)
      } catch (error) {
        console.error(`Error fetching status`, error)
      }
    }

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

    const homeTypeOptions = [
      { label: t('community.lot.availableHome'), value: '1' },
      { label: t('community.lot.modelHome'), value: '2' },
    ]


    return (
      <div className='mb-3 flex w-full flex-row flex-wrap items-end justify-between gap-4 bg-white px-0'>
        <div className='flex w-full flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-start lg:w-auto'>
          <div className='flex w-full flex-col gap-1 sm:w-auto'>
            <div className='relative w-full sm:w-72'>
              <span className='absolute top-1/2 left-3 -translate-y-1/2 text-gray-400'>
                {/* Search Icon */}
                <Search className='h-4 w-4' />
              </span>
              <Input
                className='h-10 w-full rounded-sm border border-gray-300 pr-4 pl-9 text-sm'
                placeholder={t('community.lot.searchByLotNoOrHomeDesigns')}
                type='text'
                onChange={(e) => {
                  setFilters((prev: any) => ({
                    ...prev,
                    buyerName: e.target.value,
                  }))
                }}
                value={filters.buyerName}
              />
            </div>
          </div>

          <div className='space-y-2'>
            <Select
              value={filters.agent}
              onValueChange={(val) => {
                setFilters((prev: any) => ({
                  ...prev,
                  agent: val === '0' ? '' : String(val),
                }))

              }}
            >
              <SelectTrigger
                className='flex h-10 w-[200px] justify-between border-[1.5px] border-gray-300 font-normal [&>svg]:!text-black [&>svg]:opacity-100'
                style={{ borderRadius: '5px', height: '40px' }}
              >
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

                {agents.length > 1 ? (
                  agents.map((option) => (
                    <SelectItem key={option.value} value={String(option.value)}>
                      {option.label}
                    </SelectItem>
                  ))
                ) : (
                  <div className='text-muted-foreground px-4 py-2 text-sm'>
                    {t('common.noDataFound')}
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className='flex w-full flex-col gap-1 sm:w-auto'>
            <SingleSelectDropdown
              label={t('community.lot.homeType')}
              placeholder={t('community.lot.homeType')}
              options={homeTypeOptions}
              onChange={(opt) => {
                setFilters((prev: any) => ({
                  ...prev,
                  homeType: opt?.value,
                }))
              }}
              clearTrigger={true}
            />
          </div>

          <div className='flex w-full flex-col gap-1 sm:w-auto'>
            <SingleSelectDropdown
              label={t('common.status')}
              placeholder={t('common.status')}
              options={lotStatusOptions}
              onChange={(opt) => {
                setFilters((prev: any) => ({
                  ...prev,
                  status: opt?.value,
                }))
              }}
              clearTrigger={true}
            />
          </div>
          {isHomeBuilder && isPermission && (
            <div className='flex-shrink-0'>
              <LotsDrawer homeDesigns={homeDesigns} setAddOption={setAddOption} setPage={setPage} />
            </div>)}

        </div>
      </div>
    )
  }
)

export default LotTableToolbar
