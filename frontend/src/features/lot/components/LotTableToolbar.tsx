import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import LotsDrawer from './LotsDrawer'

type Props = {
  onApplyFilter?: (filters: {
    status: string
    buyerName: string
  }) => void
}

// Dropdowns metadata
const dropdowns = [
  {
    placeholder: 'Choose Status',
    label: 'Status',
    key: 'status',
    api: '/api/status',
  },
  {
    placeholder: 'Choose Buyer',
    label: 'Buyer Name',
    key: 'buyerName',
    api: '/api/buyers',
  },
]

const LotTableToolbar = React.memo(({ onApplyFilter }: Props) => {
  const [filters, setFilters] = useState({
    status: '',
    buyerName: '',
  })

  const [options, setOptions] = useState<Record<string, string[]>>({})

  // Fetch data for dropdowns
  useEffect(() => {
    dropdowns.forEach(async (dropdown) => {
      try {
        // Mock API response
        const response = await new Promise<string[]>((resolve) =>
          setTimeout(() => {
            if (dropdown.key === 'status')
              resolve(['Available', 'Sold', 'Pending'])
            if (dropdown.key === 'buyerName')
              resolve(['John Doe', 'Jane Smith', 'Michael Johnson'])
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
    <div className='flex w-full gap-4 bg-white py-4 px-0 flex-row items-end justify-between flex-wrap'>
      {/* Left side: LotsDrawer button */}
      <div className='flex-shrink-0'>
        <LotsDrawer />
      </div>

      {/* Right side: Filters and Apply button */}
      <div className='flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:justify-end sm:flex-wrap lg:w-auto'>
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
              <SelectTrigger className='w-full sm:w-[200px]'>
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

export default LotTableToolbar
