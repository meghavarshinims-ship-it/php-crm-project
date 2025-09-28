import React, { useState, useEffect } from 'react'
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
}

// Dropdowns metadata (labels, keys, API endpoints)
const dropdowns = [
  {
    placeholder: 'Choose community',
    label: 'Community Name',
    key: 'community',
    api: '/api/communities', // replace with real API
  },
  {
    placeholder: 'Choose lot no',
    label: 'Home Design',
    key: 'homeDesign',
    api: '/api/home-designs', // replace with real API
  },
  {
    placeholder: 'Choose subdivision',
    label: 'Status',
    key: 'status',
    api: '/api/statuses', // replace with real API
  },
]

const QmiTableToolbar = React.memo(({ onApplyFilter }: Props) => {
  const [filters, setFilters] = useState({
    community: '',
    homeDesign: '',
    status: '',
  })

  const [options, setOptions] = useState<Record<string, string[]>>({})

  // Fetch data for all dropdowns
  useEffect(() => {
    dropdowns.forEach(async (dropdown) => {
      try {
        // Mock API response (replace with fetch/axios)
        const response = await new Promise<string[]>((resolve) =>
          setTimeout(() => {
            if (dropdown.key === 'community')
              resolve(['Community A', 'Community B'])
            if (dropdown.key === 'homeDesign') resolve(['Lot 101', 'Lot 102'])
            if (dropdown.key === 'status')
              resolve(['Available', 'Sold', 'Pending'])
          }, 500)
        )

        setOptions((prev) => ({ ...prev, [dropdown.key]: response }))
      } catch (error) {
        console.error(`Error fetching ${dropdown.key}`, error)
      }
    })
  }, [])

  const handleDropdownChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  const allSelected = Object.values(filters).every((val) => val !== '')

  return (
    <div className='flex w-full flex-col gap-4 bg-white p-4 lg:flex-row lg:items-center lg:justify-start'>
      <div className='flex w-full flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto'>
        {dropdowns.map((dropdown) => (
          <div
            key={dropdown.key}
            className='flex w-full flex-col gap-1 sm:w-auto'
          >
            <label className='text-sm font-medium'>{dropdown.label}</label>
            <Select
              onValueChange={(value) =>
                handleDropdownChange(dropdown.key, value)
              }
              value={filters[dropdown.key as keyof typeof filters]}
            >
              <SelectTrigger className='w-full sm:w-[260px]'>
                <SelectValue placeholder={dropdown.placeholder} />
              </SelectTrigger>
              <SelectContent>
                {(options[dropdown.key] ?? []).map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}

        {/* Apply Filter Button */}
        <div className='flex w-full flex-col gap-1 sm:w-auto'>
          <label className='invisible text-sm font-medium'>Apply</label>
          <Button
            className='w-full sm:w-[120px]'
            disabled={!allSelected}
            onClick={() => onApplyFilter?.(filters)}
          >
            Apply Filter
          </Button>
        </div>
      </div>
    </div>
  )
})

export default QmiTableToolbar
