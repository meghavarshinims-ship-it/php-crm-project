'use client'

import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Plus /*, Calendar*/,
  List,
  Calendar,
} from 'lucide-react'
import { usePermissionStore } from '@/stores/permissionStore'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { BookAppointmentDialog } from '../calendar/manage-calendar/add-appointment-dialog'

interface CalendarHeaderProps {
  currentView: 'calendar' | 'list'
  onViewChange: (view: 'calendar' | 'list') => void
  currentDate: Date
  onDateChange: (date: Date) => void
  viewType: 'daily' | 'monthly'
  onViewTypeChange: (type: 'daily' | 'monthly') => void
  searchQuery: string
  onSearchChange: (query: string) => void
}

export function CalendarHeader({
  currentView,
  onViewChange,
  currentDate,
  onDateChange,
  viewType,
  onViewTypeChange,
}: CalendarHeaderProps) {
  const [openBookingDialog, setOpenBookingDialog] = useState(false)
  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate)
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1)
    } else {
      newDate.setMonth(newDate.getMonth() + 1)
    }
    onDateChange(newDate)
  }
  const permission = usePermissionStore((state) => state.permissions)
  return (
    <div className='space-y-4'>
      {/* Top Navigation */}
      <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
        {/* View Tabs */}
        <div className='border-border flex border-b'>
          <button
            onClick={() => onViewChange('calendar')}
            className={cn(
              'border-b-2 px-4 py-2 text-sm font-medium transition-colors',
              currentView === 'calendar'
                ? 'border-blue-500 text-blue-600'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
          >
            Calendar View
          </button>
          {/* <button
            onClick={() => onViewChange('list')}
            className={cn(
              'border-b-2 px-4 py-2 text-sm font-medium transition-colors',
              currentView === 'list'
                ? 'border-blue-500 text-blue-600'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
          >
            List View
          </button> */}
        </div>
      </div>

      {/* Calendar Controls */}
      <div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
        {/* Month Navigation */}
        <div className='flex items-center gap-4'>
          <div className='border-border flex items-center rounded-lg border'>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => navigateMonth('prev')}
              className='h-10 px-3'
            >
              <ChevronLeft className='h-4 w-4' />
            </Button>
            <div className='min-w-[120px] px-4 py-2 text-center font-medium'>
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </div>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => navigateMonth('next')}
              className='h-10 px-3'
            >
              <ChevronRight className='h-4 w-4' />
            </Button>
          </div>

          {/* View Type Toggle */}
          <div className='border-border flex overflow-hidden rounded-lg border'>
            <Button
              variant={viewType === 'monthly' ? 'default' : 'ghost'}
              size='sm'
              onClick={() => onViewTypeChange('monthly')}
              className='rounded-none'
            >
              <List className='mr-2 h-4 w-4' />
              Monthly
            </Button>
            <Button
              variant={viewType === 'daily' ? 'default' : 'ghost'}
              size='sm'
              onClick={() => onViewTypeChange('daily')}
              className='border-border rounded-none border-r'
            >
              <Calendar className='mr-2 h-4 w-4' />
              Daily
            </Button>
          </div>

          {/* <div className='border-border flex overflow-hidden rounded-lg border'>
            <Button
              variant='outline'
              size='sm'
              onClick={() => {
                onDateChange(new Date())
                onViewTypeChange('daily')
              }}
              className='rounded-none'
              //   disabled={isToday(currentDate)}
            >
              Today
            </Button>
          </div> */}
        </div>

        {/* Right Controls */}

        <div className='flex items-center gap-3'>
          {permission.includes('calendar.add') && (
            <Button
              className='bg-blue-600 hover:bg-blue-700'
              onClick={() => {
                setOpenBookingDialog(true)
              }}
            >
              <Plus className='mr-2 h-4 w-4' />
              Add
            </Button>
          )}
        </div>
      </div>
      <BookAppointmentDialog
        open={openBookingDialog}
        onOpenChange={setOpenBookingDialog}
      />
    </div>
  )
}
