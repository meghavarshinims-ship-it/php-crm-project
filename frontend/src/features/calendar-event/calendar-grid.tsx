'use client'

import { CalendarDay } from './calendar-day'

interface CalendarGridProps {
  currentDate: Date
  viewType: 'daily' | 'monthly'
  selectedUsers: string[]
}

interface CalendarEvent {
  id: string
  title: string
  time?: string
  attendees?: string[]
  type: 'meeting' | 'event' | 'blocked'
  color?: string
}

// Mock data for demonstration
const mockEvents: Record<string, CalendarEvent[]> = {
  '14': [
    {
      id: '1',
      title: 'New Lead',
      attendees: ['user1', 'user2'],
      type: 'event',
      color: 'blue',
    },
  ],
  '28': [
    {
      id: '2',
      title: 'Sales Meeti...',
      time: '12pm to 3pm',
      attendees: ['user1', 'user2'],
      type: 'meeting',
      color: 'blue',
    },
  ],
  '29': [
    {
      id: '3',
      title: 'Block off Time',
      type: 'blocked',
      color: 'pink',
    },
  ],
}

export function CalendarGrid({
  currentDate,
  viewType,
  selectedUsers,
}: CalendarGridProps) {
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  // Get first day of month and calculate grid
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startDate = new Date(firstDay)
  startDate.setDate(startDate.getDate() - firstDay.getDay() + 1) // Start from Monday

  const days = []
  const currentGridDate = new Date(startDate)

  // Generate 6 weeks (42 days) for the calendar grid
  for (let i = 0; i < 42; i++) {
    const dayNumber = currentGridDate.getDate()
    const isCurrentMonth = currentGridDate.getMonth() === month
    const events = isCurrentMonth ? mockEvents[dayNumber.toString()] || [] : []

    days.push({
      date: new Date(currentGridDate),
      dayNumber,
      isCurrentMonth,
      events,
    })

    currentGridDate.setDate(currentGridDate.getDate() + 1)
  }

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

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
