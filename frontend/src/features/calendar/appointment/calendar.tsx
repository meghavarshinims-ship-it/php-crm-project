'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, Globe } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useAppointments } from './appointment-provider'

export function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date())

  const { formData, setFormData, calendarAvailability } = useAppointments()

  const onDateSelect = (date: Date) => {
    setFormData((prev) => ({
      ...prev,
      start_time: date,
      end_time: date,
      selected_time: '',
    }))
  }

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

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()

    const days = []

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null)
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day))
    }

    return days
  }

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth((prev) => {
      const newMonth = new Date(prev)
      if (direction === 'prev') {
        newMonth.setMonth(prev.getMonth() - 1)
      } else {
        newMonth.setMonth(prev.getMonth() + 1)
      }
      return newMonth
    })
  }

  const days = getDaysInMonth(currentMonth)

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h3 className='text-foreground font-medium'>
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </h3>
        <div className='flex items-center space-x-1'>
          <Button
            variant='ghost'
            size='sm'
            onClick={() => navigateMonth('prev')}
          >
            <ChevronLeft className='h-4 w-4' />
          </Button>
          <Button
            variant='ghost'
            size='sm'
            onClick={() => navigateMonth('next')}
          >
            <ChevronRight className='h-4 w-4' />
          </Button>
        </div>
      </div>

      <div className='grid grid-cols-7 gap-1 text-center'>
        {dayNames.map((day) => (
          <div
            key={day}
            className='text-muted-foreground p-2 text-xs font-medium'
          >
            {day}
          </div>
        ))}

        {days.map((day, index) => (
          <div key={index} className='aspect-square'>
            {day && (
              <Button
                variant='ghost'
                size='sm'
                className={cn(
                  'h-full w-full text-sm',
                  formData.start_time &&
                    day.toDateString() === formData.start_time.toDateString() &&
                    'bg-primary text-primary-foreground hover:bg-primary/90'
                )}
                onClick={() => onDateSelect(day)}
                disabled={
                  day.setHours(0, 0, 0, 0) < new Date().setHours(0, 0, 0, 0)
                }
              >
                {day.getDate()}
              </Button>
            )}
          </div>
        ))}
      </div>

      <div className='text-muted-foreground flex items-center space-x-2 border-t pt-4 text-sm'>
        <Globe className='h-4 w-4' />
        <span>{calendarAvailability?.calendar.timezone}</span>
      </div>
    </div>
  )
}
