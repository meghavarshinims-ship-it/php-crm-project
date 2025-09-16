import { useState } from 'react'
import { useParams, useRouter } from '@tanstack/react-router'
import {
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  MoreHorizontal,
  Search,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { FilterDropdown } from './components/fiter-dropdown'
import { mockCalendars } from './mock.data'

export default function CalendarManagement() {
  const router = useRouter()
  const { identifier } = useParams({
    from: '/$identifier/_authenticated/calendar/',
  })
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [ownedByFilter, setOwnedByFilter] = useState('All')
  const [selectedCalendars, setSelectedCalendars] = useState<string[]>([])
  const [currentPage, setCurrentPage] = useState(3)

  const filteredCalendars = mockCalendars.filter((calendar) => {
    const matchesSearch =
      calendar.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      calendar.owner.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus =
      statusFilter === 'All' || calendar.status === statusFilter
    const matchesType = typeFilter === 'All' || calendar.type === typeFilter
    const matchesOwner =
      ownedByFilter === 'All' || calendar.owner === ownedByFilter

    return matchesSearch && matchesStatus && matchesType && matchesOwner
  })

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCalendars(filteredCalendars.map((cal) => cal.id))
    } else {
      setSelectedCalendars([])
    }
  }

  const handleSelectCalendar = (calendarId: string, checked: boolean) => {
    if (checked) {
      setSelectedCalendars([...selectedCalendars, calendarId])
    } else {
      setSelectedCalendars(selectedCalendars.filter((id) => id !== calendarId))
    }
  }

  const clearFilters = () => {
    setSearchTerm('')
    setStatusFilter('All')
    setTypeFilter('All')
    setOwnedByFilter('All')
  }

  const hasActiveFilters =
    searchTerm ||
    statusFilter !== 'All' ||
    typeFilter !== 'All' ||
    ownedByFilter !== 'All'

  return (
    <div className='min-h-screen bg-gray-50 p-6'>
      <div className='mx-auto max-w-7xl'>
        {/* Header with Search and Filters */}
        <div className='mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
          <div className='flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:gap-4'>
            {/* Search */}
            <div className='relative w-full sm:w-80'>
              <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400' />
              <Input
                placeholder='Search'
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className='pl-10'
              />
            </div>

            {/* Status Filter */}
            <FilterDropdown
              label='Status'
              value={statusFilter}
              onValueChange={setStatusFilter}
              options={[
                { value: 'All', label: 'All' },
                { value: 'Active', label: 'Active' },
                { value: 'Inactive', label: 'Inactive' },
              ]}
              className='w-full sm:w-48'
            />

            {/* Type Filter */}
            <FilterDropdown
              label='Type'
              value={typeFilter}
              onValueChange={setTypeFilter}
              options={[
                { value: 'All', label: 'All' },
                { value: 'Personal', label: 'Personal' },
                { value: 'Event', label: 'Event' },
              ]}
              className='w-full sm:w-44'
            />

            {/* Owned By Filter */}
            <FilterDropdown
              label='Owned by'
              value={ownedByFilter}
              onValueChange={setOwnedByFilter}
              options={[
                { value: 'All', label: 'All' },
                ...Array.from(
                  new Set(mockCalendars.map((cal) => cal.owner))
                ).map((owner) => ({
                  value: owner,
                  label: owner,
                })),
              ]}
              className='w-full sm:w-56'
            />

            {/* Clear Filter */}
            {hasActiveFilters && (
              <Button
                variant='ghost'
                size='sm'
                onClick={clearFilters}
                className='w-full text-gray-600 hover:text-gray-900 sm:w-auto'
              >
                <X className='mr-1 h-4 w-4' />
                Clear Filter
              </Button>
            )}
          </div>

          {/* Help Button */}
          <div className='flex justify-end lg:justify-start'>
            <Button
              onClick={() =>
                router.navigate({
                  to: '/$identifier/calendar/$id',
                  params: {
                    identifier,
                    id: 'add',
                  },
                })
              }
            >
              <CirclePlus className='h-4 w-4' />
              Add Calendar
            </Button>
          </div>
        </div>

        {/* Table */}
        <div className='rounded-lg bg-white shadow'>
          <div className='overflow-x-auto'>
            <table className='w-full'>
              <thead className='border-b bg-gray-50'>
                <tr>
                  <th className='w-12 px-4 py-3'>
                    <Checkbox
                      checked={
                        selectedCalendars.length === filteredCalendars.length &&
                        filteredCalendars.length > 0
                      }
                      onCheckedChange={handleSelectAll}
                    />
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    Calendar Name
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    Duration
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    Type
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    Status
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    Date Updated
                  </th>
                  <th className='px-4 py-3 text-left text-sm font-medium text-gray-900'>
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className='divide-y divide-gray-200'>
                {filteredCalendars.map((calendar) => (
                  <tr key={calendar.id} className='hover:bg-gray-50'>
                    <td className='px-4 py-4'>
                      <Checkbox
                        checked={selectedCalendars.includes(calendar.id)}
                        onCheckedChange={(checked) =>
                          handleSelectCalendar(calendar.id, checked as boolean)
                        }
                      />
                    </td>
                    <td className='px-4 py-4'>
                      <div>
                        <div className='font-medium text-gray-900'>
                          {calendar.name}
                        </div>
                        <div className='text-sm text-gray-500'>
                          id: {calendar.calendarId}
                        </div>
                      </div>
                    </td>
                    <td className='px-4 py-4 text-sm text-gray-600'>
                      {calendar.duration}
                    </td>
                    <td className='px-4 py-4 text-sm text-gray-600'>
                      {calendar.type}
                    </td>
                    <td className='px-4 py-4'>
                      <Badge
                        variant={
                          calendar.status === 'Active' ? 'default' : 'secondary'
                        }
                        className={
                          calendar.status === 'Active'
                            ? 'bg-green-100 text-green-800 hover:bg-green-100'
                            : 'bg-red-100 text-red-800 hover:bg-red-100'
                        }
                      >
                        {calendar.status}
                      </Badge>
                    </td>
                    <td className='px-4 py-4 text-sm text-gray-600'>
                      {calendar.dateUpdated}
                    </td>
                    <td className='px-4 py-4'>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant='ghost' size='icon'>
                            <MoreHorizontal className='h-4 w-4' />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end'>
                          <DropdownMenuItem>Edit</DropdownMenuItem>
                          <DropdownMenuItem>Duplicate</DropdownMenuItem>
                          <DropdownMenuItem>Archive</DropdownMenuItem>
                          <DropdownMenuItem className='text-red-600'>
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className='flex items-center justify-between border-t px-4 py-3'>
            <div className='flex items-center gap-2'>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className='mr-1 h-4 w-4' />
                Go Back
              </Button>
            </div>

            <div className='flex items-center gap-1'>
              {[1, 2, 3, 4, 5, 6].map((page) => (
                <Button
                  key={page}
                  variant={currentPage === page ? 'default' : 'ghost'}
                  size='sm'
                  onClick={() => setCurrentPage(page)}
                  className={
                    currentPage === page ? 'bg-blue-600 hover:bg-blue-700' : ''
                  }
                >
                  {page}
                </Button>
              ))}
              <span className='px-2 text-sm text-gray-500'>...</span>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => setCurrentPage(10)}
              >
                10
              </Button>
            </div>

            <div className='flex items-center gap-2'>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => setCurrentPage(Math.min(10, currentPage + 1))}
                disabled={currentPage === 10}
              >
                Next
                <ChevronRight className='ml-1 h-4 w-4' />
              </Button>
              <span className='text-sm text-gray-500'>
                Showing 60 of 200 results
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
