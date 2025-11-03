'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface MiniCalendarProps {
  currentDate: Date
  setCurrentDate: (date: Date) => void
}

export default function MiniCalendar({
  currentDate,
  setCurrentDate,
}: MiniCalendarProps) {
  const [miniDate, setMiniDate] = useState(new Date(currentDate))

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }

  const handlePrevMonth = () => {
    setMiniDate(new Date(miniDate.getFullYear(), miniDate.getMonth() - 1))
  }

  const handleNextMonth = () => {
    setMiniDate(new Date(miniDate.getFullYear(), miniDate.getMonth() + 1))
  }

  const handleDateClick = (day: number) => {
    const newDate = new Date(miniDate.getFullYear(), miniDate.getMonth(), day)
    setCurrentDate(newDate)
  }

  const monthYear = miniDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
  const daysInMonth = getDaysInMonth(miniDate)
  const firstDay = getFirstDayOfMonth(miniDate)
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const emptyDays = Array.from({ length: firstDay }, (_, i) => i)

  const isToday = (day: number) => {
    const today = new Date()
    return (
      day === today.getDate() &&
      miniDate.getMonth() === today.getMonth() &&
      miniDate.getFullYear() === today.getFullYear()
    )
  }

  const isSelected = (day: number) => {
    return (
      day === currentDate.getDate() &&
      miniDate.getMonth() === currentDate.getMonth() &&
      miniDate.getFullYear() === currentDate.getFullYear()
    )
  }

  return (
    <div className='bg-card rounded-lg p-1'>
      <div className='mb-3 flex items-center justify-between'>
        <h3 className='text-foreground text-sm font-semibold'>{monthYear}</h3>
        <div className='flex gap-1'>
          <Button
            variant='ghost'
            size='icon'
            className='h-6 w-6'
            onClick={handlePrevMonth}
          >
            <ChevronLeft className='h-3 w-3' />
          </Button>
          <Button
            variant='ghost'
            size='icon'
            className='h-6 w-6'
            onClick={handleNextMonth}
          >
            <ChevronRight className='h-3 w-3' />
          </Button>
        </div>
      </div>

      <div className='mb-2 grid grid-cols-7 gap-1'>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div
            key={day}
            className='text-muted-foreground h-6 text-center text-xs font-semibold'
          >
            {day}
          </div>
        ))}
      </div>

      <div className='grid grid-cols-7 gap-1'>
        {emptyDays.map((_, i) => (
          <div key={`empty-${i}`} className='h-6'></div>
        ))}
        {days.map((day) => (
          <button
            key={day}
            onClick={() => handleDateClick(day)}
            className={`flex h-6 items-center justify-center rounded text-xs font-medium transition-colors ${
              isSelected(day)
                ? 'bg-primary text-primary-foreground'
                : isToday(day)
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200'
                  : 'hover:bg-muted text-foreground'
            }`}
          >
            {day}
          </button>
        ))}
      </div>
    </div>
  )
}
