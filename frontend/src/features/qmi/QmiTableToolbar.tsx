// QmiTableToolbar.tsx
import React, { useState, useEffect } from 'react'
import { Mail } from 'lucide-react'
import { getCommunities, getLotStatus, getHomeDesigns } from '@/api/Dropdown'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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
}

interface DropdownOption {
  label: string
  value: string
}

// Cache for dropdown data
let dropdownCache: Record<string, DropdownOption[]> | null = null
let loadingPromise: Promise<void> | null = null

const QmiTableToolbar = React.memo(
  ({ onApplyFilter, onFilterChange, currentFilters }: Props) => {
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

    const handleApplyFilter = () => {
      if (onApplyFilter) {
        onApplyFilter(filters)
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

    return (
      <div className='flex w-full flex-col gap-4 bg-white p-4 lg:flex-row lg:items-center lg:justify-start'>
        <div className='flex w-full flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto'>
          <div className='flex w-full flex-col gap-1 sm:w-auto'>
            <label className='text-sm font-medium'>Community Name</label>
            <Select
              onValueChange={(value) =>
                handleDropdownChange('community', value)
              }
              value={filters.community}
            >
              <SelectTrigger className='w-full sm:w-[260px]'>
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
              <SelectTrigger className='w-full sm:w-[260px]'>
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
              <SelectTrigger className='w-full sm:w-[260px]'>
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

          <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end'>
            <div className='flex flex-col gap-1'>
              <label className='invisible text-sm font-medium'>Apply</label>
              <Button
                className='w-full sm:w-[120px]'
                onClick={handleApplyFilter}
              >
                Apply Filter
              </Button>
            </div>

            <div className='flex flex-col gap-1'>
              <label className='invisible text-sm font-medium'>Clear</label>
              <Button
                variant='outline'
                className='w-full sm:w-[120px]'
                onClick={handleClearFilters}
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </div>
        <Button>
          <Mail className='h-5 w-5' />
        </Button>
      </div>
    )
  }
)

export default QmiTableToolbar
