'use client'

import { useEffect } from 'react'
import { format } from 'date-fns'
import { CalendarDay } from './calendar-day'

interface CalendarGridProps {
  currentDate: Date
  viewType: 'daily' | 'monthly'
  events: Record<string, any[]>
}

export function CalendarGrid({
  currentDate,
  events: calendarEvents,
}: CalendarGridProps) {
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  // Get first day of month and calculate grid
  const firstDay = new Date(year, month, 1)
  const startDate = new Date(firstDay)
  startDate.setDate(startDate.getDate() - firstDay.getDay() + 1) // Start from Monday

  const days = []
  const currentGridDate = new Date(startDate)

  // Generate 6 weeks (42 days) for the calendar grid
  for (let i = 0; i < 42; i++) {
    const dayNumber = format(currentGridDate, 'yyyy-MM-dd')
    const isCurrentMonth = currentGridDate.getMonth() === month
    const events = isCurrentMonth
      ? calendarEvents[dayNumber.toString()] || []
      : []

    days.push({
      date: new Date(currentGridDate),
      dayNumber: currentGridDate.getDate(),
      isCurrentMonth,
      events,
    })

    currentGridDate.setDate(currentGridDate.getDate() + 1)
  }

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  useEffect(() => {
    console.log(calendarEvents)
  }, [calendarEvents])

  return (
    <div className='border-border overflow-hidden rounded-lg border bg-white'>
      {/* Header */}
      <div className='border-border grid grid-cols-7 border-b'>
        {weekDays.map((day) => (
          <div
            key={day}
            className='text-muted-foreground bg-muted/30 p-3 text-center text-sm font-medium'
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className='grid grid-cols-7'>
        {days.map((day, index) => (
          <CalendarDay
            key={index}
            date={day.date}
            dayNumber={day.dayNumber}
            isCurrentMonth={day.isCurrentMonth}
            events={day.events}
            isToday={day.date.toDateString() === new Date().toDateString()}
          />
        ))}
      </div>
    </div>
  )
}
