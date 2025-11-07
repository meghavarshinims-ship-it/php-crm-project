'use client'

import { ChevronLeft, ChevronRight, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface HeaderProps {
  view: 'day' | 'week' | 'month'
  setView: (view: 'day' | 'week' | 'month') => void
  currentDate: Date
  setCurrentDate: (date: Date) => void
  onMenuClick: () => void
  onAddSchedule: () => void 
}

export default function Header({
  view,
  setView,
  currentDate,
  setCurrentDate,
  onMenuClick,
  onAddSchedule,
}: HeaderProps) {
  const handlePrevious = () => {
    const newDate = new Date(currentDate)
    if (view === 'day') newDate.setDate(newDate.getDate() - 1)
    else if (view === 'week') newDate.setDate(newDate.getDate() - 7)
    else newDate.setMonth(newDate.getMonth() - 1)
    setCurrentDate(newDate)
  }

  const handleNext = () => {
    const newDate = new Date(currentDate)
    if (view === 'day') newDate.setDate(newDate.getDate() + 1)
    else if (view === 'week') newDate.setDate(newDate.getDate() + 7)
    else newDate.setMonth(newDate.getMonth() + 1)
    setCurrentDate(newDate)
  }

  const handleToday = () => {
    setCurrentDate(new Date())
  }

  const monthYear = currentDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className='border-border bg-card border-b p-2 md:p-4'>
      <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-0'>
        <div className='flex items-center gap-2 md:gap-4'>
          <Button
            variant='ghost'
            size='icon'
            onClick={onMenuClick}
            className='md:hidden'
          >
            <Menu className='h-4 w-4' />
          </Button>

          <div className='flex gap-1 md:gap-2'>
            <Button
              variant={view === 'day' ? 'default' : 'outline'}
              size='sm'
              onClick={() => setView('day')}
              className='text-xs font-medium md:text-sm'
            >
              Day
            </Button>
            <Button
              variant={view === 'week' ? 'default' : 'outline'}
              size='sm'
              onClick={() => setView('week')}
              className='text-xs font-medium md:text-sm'
            >
              Week
            </Button>
            <Button
              variant={view === 'month' ? 'default' : 'outline'}
              size='sm'
              onClick={() => setView('month')}
              className='text-xs font-medium md:text-sm'
            >
              Month
            </Button>
          </div>
        </div>

        <div className='flex items-center gap-1 md:gap-2'>
          <Button
            variant='ghost'
            size='icon'
            onClick={handlePrevious}
            className='h-8 w-8 md:h-10 md:w-10'
          >
            <ChevronLeft className='h-4 w-4' />
          </Button>
          <Button
            variant='ghost'
            size='sm'
            onClick={handleToday}
            className='min-w-16 text-xs md:min-w-24 md:text-sm'
          >
            Today
          </Button>
          <Button
            variant='ghost'
            size='icon'
            onClick={handleNext}
            className='h-8 w-8 md:h-10 md:w-10'
          >
            <ChevronRight className='h-4 w-4' />
          </Button>

          <div className='text-foreground ml-2 text-sm font-semibold whitespace-nowrap md:ml-4 md:text-lg'>
            {monthYear}
          </div>
        </div>

        <div className='flex items-center gap-1 md:gap-2'>
          <Button
            className='bg-primary text-primary-foreground px-2 text-xs md:px-4 md:text-sm'
            onClick={onAddSchedule}
          >
            <span className='hidden sm:inline'>+ Add Schedule</span>
            <span className='sm:hidden'>+</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
