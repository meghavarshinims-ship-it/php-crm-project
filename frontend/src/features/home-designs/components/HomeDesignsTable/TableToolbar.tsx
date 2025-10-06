// TableToolbar.tsx - Updated version
import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Search } from 'lucide-react'
//import { getCommunities } from '@/api/Dropdown'
import { getHomeDesignStories } from '@/api/Dropdown'
import { getHomeDesignStatus } from '@/api/Dropdown'
import { Button } from '@/components/ui/button'
import { SingleSelectDropdown } from '@/components/common-table/selectDropDown/SingleSelectDropdown'

type Props = {
  onExportClick?: () => void
  onFiltersChange?: (filters: {
    search: string
    community: string
    story: string
    status_get: string
    page?: number
  }) => void
  currentFilters?: {
    search: string
    community: string
    story: string
    status_get: string
  }
}

const TableToolbar = React.memo(
  ({ onExportClick, onFiltersChange, currentFilters }: Props) => {
    const [searchInput, setSearchInput] = useState(currentFilters?.search || '')
    /*  const [communities, setCommunities] = useState<
      { label: string; value: string }[]
    >([]) */
    const [stories, setStories] = useState<{ label: string; value: string }[]>(
      []
    )
    const [statuses, setStatuses] = useState<
      { label: string; value: string }[]
    >([])
    const [selectedCommunity, setSelectedCommunity] = useState(
      currentFilters?.community || ''
    )
    const [selectedStory, setSelectedStory] = useState(
      currentFilters?.story || ''
    )
    const [selectedStatus, setSelectedStatus] = useState(
      currentFilters?.status_get || ''
    )

    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const isInitialMount = useRef(true)

    // Fetch dropdown data
    useEffect(() => {
      const fetchDropdownData = async () => {
        try {
          const [storiesData, statusesData] = await Promise.all([
            // getCommunities(),
            getHomeDesignStories(),
            getHomeDesignStatus(),
          ])

          /* setCommunities(
            communitiesData.map((item: any) => ({
              label: item.name,
              value: item.id.toString(),
            }))
          ) */

          setStories(
            storiesData.map((item: any) => ({
              label: item.title || item.story,
              value: item.id.toString(),
            }))
          )

          setStatuses(
            statusesData.map((item: any) => ({
              label: item.name,
              value: item.id.toString(),
            }))
          )
        } catch (error) {
          console.error('Error fetching dropdown data:', error)
        }
      }

      fetchDropdownData()
    }, [])

    // Sync with currentFilters prop
    useEffect(() => {
      if (currentFilters) {
        setSearchInput(currentFilters.search || '')
        setSelectedCommunity(currentFilters.community || '')
        setSelectedStory(currentFilters.story || '')
        setSelectedStatus(currentFilters.status_get || '')
      }
    }, [currentFilters])

    // Debounced search and filter updates
    useEffect(() => {
      // Skip the initial mount to prevent double calls
      if (isInitialMount.current) {
        isInitialMount.current = false
        return
      }

      const handler = setTimeout(() => {
        onFiltersChange?.({
          search: searchInput.trim(),
          community: selectedCommunity,
          story: selectedStory,
          status_get: selectedStatus,
          page: 1, // Reset to first page when filters change
        })
      }, 500)

      return () => clearTimeout(handler)
    }, [
      searchInput,
      selectedCommunity,
      selectedStory,
      selectedStatus,
      onFiltersChange,
    ])

    const handleAddHomes = () => {
      navigate({ to: `/${identifier}/home-designs/add/` })
    }

    const [resetKey, setResetKey] = useState(0)

    const clearFilters = () => {
      setSearchInput('')
      setSelectedCommunity('')
      setSelectedStory('')
      setSelectedStatus('')

      // Force reset of dropdown internal state
      setResetKey((prev) => prev + 1)

      // Immediately trigger filter change
      onFiltersChange?.({
        search: '',
        community: '',
        story: '',
        status_get: '',
        page: 1,
      })
    }

    const hasActiveFilters =
      searchInput || selectedCommunity || selectedStory || selectedStatus

    return (
      <div className='flex w-full flex-col gap-4 rounded-xl bg-white p-4 lg:flex-row lg:items-center lg:justify-between'>
        <div className='flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto'>
          {/* Search Field */}
          <div className='relative w-full sm:w-72'>
            <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500' />
            <input
              type='text'
              placeholder='Search Home Design'
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className='h-10 w-full rounded-sm border border-gray-300 pr-4 pl-10 text-sm'
            />
          </div>

          <div className='flex gap-4'>
            {/*   <SingleSelectDropdown
              key={`community-${resetKey}`}
              label='Community'
              placeholder='Community'
              options={communities}
              value={
                communities.find((opt) => opt.value === selectedCommunity) ||
                null
              }
              onChange={(opt) => setSelectedCommunity(opt?.value || '')}
              clearTrigger={resetKey > 0}
            /> */}

            <SingleSelectDropdown
              key={`story-${resetKey}`}
              label='Home Stories'
              placeholder='Story'
              options={stories}
              value={stories.find((opt) => opt.value === selectedStory) || null}
              onChange={(opt) => setSelectedStory(opt?.value || '')}
              clearTrigger={resetKey > 0}
            />

            <SingleSelectDropdown
              key={`status-${resetKey}`}
              label='Status'
              placeholder='Status'
              options={statuses}
              value={
                statuses.find((opt) => opt.value === selectedStatus) || null
              }
              onChange={(opt) => setSelectedStatus(opt?.value || '')}
              clearTrigger={resetKey > 0}
            />

            {hasActiveFilters && (
              <Button variant='outline' onClick={clearFilters} className='h-10'>
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        {/* Buttons Section */}
        <div className='flex w-full items-center justify-end gap-2 sm:w-auto'>
          <Button
            className='rounded-lg bg-[var(--crm-btn-color)] p-2 text-white'
            onClick={handleAddHomes}
            variant={'default'}
          >
            <img src='/images/Employee/AddIcon.svg' alt='AddIcon' />
          </Button>

          <button
            onClick={() => onExportClick?.()}
            className='rounded-lg border border-gray-300 p-2 hover:bg-gray-50'
            aria-label='Export home designs'
            title='Export home designs'
          >
            <img src='/images/Employee/exportArrow.svg' alt='ExportIcon' />
          </button>
        </div>
      </div>
    )
  }
)

TableToolbar.displayName = 'TableToolbar'

export default TableToolbar
