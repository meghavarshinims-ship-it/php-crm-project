import React, { useState, useEffect } from 'react'
import { Mail, FileDown } from 'lucide-react'
import { getCommunities, getLotStatus, getHomeDesigns } from '@/api/Dropdown'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { MailDialog } from '@/features/qmi/components/MailDialog'

type Props = {
  onApplyFilter?: (filters: {
    community: string
    homeDesign: string
    status: string
  }) => void
  onFilterChange?: (filters: {
    community: string
    homeDesign: string
    status: string
  }) => void
  currentFilters?: {
    community: string
    homeDesign: string
    status: string
  }
  selectedRowsCount?: number
  selectedRowIds?: number[]
  onSendEmail?: (selectedIds: number[]) => void
  onExportClick?: () => void
}

interface DropdownOption {
  label: string
  value: string
}

// Cache for dropdown data
let dropdownCache: Record<string, DropdownOption[]> | null = null
let loadingPromise: Promise<void> | null = null

const QmiTableToolbar = React.memo(
  ({
    onApplyFilter,
    onFilterChange,
    currentFilters,
    selectedRowsCount = 0,
    selectedRowIds = [],
    onExportClick,
  }: Props) => {
    const [filters, setFilters] = useState({
      community: currentFilters?.community || '',
      homeDesign: currentFilters?.homeDesign || '',
      status: currentFilters?.status || '',
    })

    const [options, setOptions] = useState<Record<string, DropdownOption[]>>({
      community: [],
      homeDesign: [],
      status: [],
    })

    const [loading, setLoading] = useState({
      community: true,
      homeDesign: true,
      status: true,
    })

    useEffect(() => {
      if (currentFilters) {
        setFilters({
          community: currentFilters.community || '',
          homeDesign: currentFilters.homeDesign || '',
          status: currentFilters.status || '',
        })
      }
    }, [currentFilters])

    useEffect(() => {
      const fetchDropdownData = async () => {
        // Return cached data if available
        if (dropdownCache) {
          setOptions(dropdownCache)
          setLoading({ community: false, homeDesign: false, status: false })
          return
        }

        // Return existing promise if already loading
        if (loadingPromise) {
          await loadingPromise
          return
        }

        try {
          setLoading({ community: true, homeDesign: true, status: true })

          loadingPromise = Promise.all([
            getCommunities(),
            getLotStatus(),
            getHomeDesigns(),
          ]).then(([communitiesData, statusData, homeDesignsData]) => {
            const newOptions = {
              community: communitiesData.map((item: any) => ({
                label: item.name,
                value: item.id.toString(),
              })),
              status: statusData.map((item: any) => ({
                label: item.name,
                value: item.id.toString(),
              })),
              homeDesign: homeDesignsData.map((item: any) => ({
                label: item.name,
                value: item.id.toString(),
              })),
            }

            dropdownCache = newOptions
            setOptions(newOptions)
            setLoading({ community: false, homeDesign: false, status: false })
          })

          await loadingPromise
        } catch (error) {
          console.error('Error fetching dropdown data:', error)
          setLoading({
            community: false,
            homeDesign: false,
            status: false,
          })
        } finally {
          loadingPromise = null
        }
      }

      fetchDropdownData()
    }, [])

    const handleDropdownChange = (key: string, value: string) => {
      const newFilters = { ...filters, [key]: value }
      setFilters(newFilters)

      if (onFilterChange) {
        onFilterChange(newFilters)
      }
    }

    const handleClearFilters = () => {
      const clearedFilters = {
        community: '',
        homeDesign: '',
        status: '',
      }
      setFilters(clearedFilters)

      if (onFilterChange) {
        onFilterChange(clearedFilters)
      }
      if (onApplyFilter) {
        onApplyFilter(clearedFilters)
      }
    }

    // Check if any filters are applied (not empty and not 'all')
    const hasActiveFilters =
      (filters.community && filters.community !== 'all') ||
      (filters.homeDesign && filters.homeDesign !== 'all') ||
      (filters.status && filters.status !== 'all')

    return (
      <>
        <div className='flex w-full flex-col gap-4 bg-white p-4 lg:flex-row lg:items-end lg:justify-between'>
          <div className='flex w-full flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end lg:w-auto'>
            <div className='flex w-full flex-col gap-1 sm:w-auto'>
              <label className='text-sm font-medium'>Community Name</label>
              <Select
                onValueChange={(value) =>
                  handleDropdownChange('community', value)
                }
                value={filters.community}
              >
                <SelectTrigger className='w-full sm:w-[200px]'>
                  <SelectValue placeholder='Choose community' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All Communities</SelectItem>
                  {loading.community ? (
                    <SelectItem value='loading' disabled>
                      Loading...
                    </SelectItem>
                  ) : (
                    options.community.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className='flex w-full flex-col gap-1 sm:w-auto'>
              <label className='text-sm font-medium'>Home Design</label>
              <Select
                onValueChange={(value) =>
                  handleDropdownChange('homeDesign', value)
                }
                value={filters.homeDesign}
              >
                <SelectTrigger className='w-full sm:w-[200px]'>
                  <SelectValue placeholder='Choose home design' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All Home Designs</SelectItem>
                  {loading.homeDesign ? (
                    <SelectItem value='loading' disabled>
                      Loading...
                    </SelectItem>
                  ) : (
                    options.homeDesign.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className='flex w-full flex-col gap-1 sm:w-auto'>
              <label className='text-sm font-medium'>Status</label>
              <Select
                onValueChange={(value) => handleDropdownChange('status', value)}
                value={filters.status}
              >
                <SelectTrigger className='w-full sm:w-[180px]'>
                  <SelectValue placeholder='Choose status' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All Statuses</SelectItem>
                  {loading.status ? (
                    <SelectItem value='loading' disabled>
                      Loading...
                    </SelectItem>
                  ) : (
                    options.status.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Show Clear Filters button only when filters are applied */}
            {hasActiveFilters && (
              <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end'>
                <div className='flex flex-col gap-1'>
                  <Button
                    variant='outline'
                    className='w-full sm:w-[120px]'
                    onClick={handleClearFilters}
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons - Only show when rows are selected */}
          {selectedRowsCount > 0 && (
            <div className='flex w-full items-end justify-end gap-2 sm:w-auto'>
              <MailDialog
                selectedQmiLots={selectedRowIds}
                isMultiple={true}
                trigger={
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button className='w-full sm:w-fit'>
                          <Mail className='h-5 w-5' />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Send Mail</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                }
              />

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={() => onExportClick?.()}
                      className='rounded-lg border-[1.5px] border-gray-300 bg-white px-2 hover:bg-gray-300 hover:shadow'
                      title='Download Selected QMI Lots'
                    >
                      <FileDown className='h-5 w-6 text-gray-600' />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Download Selected QMI Lots</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          )}
        </div>
      </>
    )
  }
)

export default QmiTableToolbar
