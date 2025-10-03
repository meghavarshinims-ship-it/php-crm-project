'use client'

import { useEffect } from 'react'
import { CalendarDay } from './calendar-day'
import { useListAppointments } from './hooks/useListAppointments'

interface CalendarGridProps {
  currentDate: Date
  viewType: 'daily' | 'monthly'
  selectedUsers: string[]
}

export function CalendarGrid({ currentDate , selectedUsers}: CalendarGridProps) {
  const { data: calendarEvents = {} } = useListAppointments({
    calendar_id: '',
    team_member: selectedUsers?.length ? selectedUsers.join(",") : "",
  })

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
    const dayNumber = currentGridDate.getDate()
    const isCurrentMonth = currentGridDate.getMonth() === month
    const events = isCurrentMonth
      ? calendarEvents[dayNumber.toString()] || []
      : []

    days.push({
      date: new Date(currentGridDate),
      dayNumber,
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
