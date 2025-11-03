'use client'

import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
} from 'date-fns'

interface MonthViewProps {
  date: Date
}

const EVENTS = [
  {
    id: 1,
    title: 'Weekly Report',
    date: new Date(2025, 9, 8),
    color: 'bg-blue-500',
  },
  {
    id: 2,
    title: 'Standup Call',
    date: new Date(2025, 9, 9),
    color: 'bg-blue-500',
  },
  {
    id: 3,
    title: 'Design Critique',
    date: new Date(2025, 9, 9),
    color: 'bg-yellow-500',
  },
  {
    id: 4,
    title: 'Design Class',
    date: new Date(2025, 9, 8),
    color: 'bg-yellow-500',
  },
  {
    id: 5,
    title: 'Breakfast',
    date: new Date(2025, 9, 11),
    color: 'bg-red-500',
  },
  {
    id: 6,
    title: 'Go to Spa',
    date: new Date(2025, 9, 10),
    color: 'bg-yellow-500',
  },
  {
    id: 7,
    title: 'Group-Work',
    date: new Date(2023, 7, 11),
    color: 'bg-yellow-500',
  },
  {
    id: 8,
    title: 'Prototyping',
    date: new Date(2023, 7, 12),
    color: 'bg-blue-500',
  },
  {
    id: 9,
    title: 'Lunch',
    date: new Date(2023, 7, 12),
    color: 'bg-red-500',
  },
  {
    id: 10,
    title: 'Your Birthday',
    date: new Date(2023, 7, 8),
    color: 'bg-red-500',
  },
  {
    id: 11,
    title: 'Meeting with Client',
    date: new Date(2023, 7, 11),
    color: 'bg-blue-500',
  },
  {
    id: 12,
    title: 'P2P Zoom',
    date: new Date(2023, 7, 9),
    color: 'bg-yellow-500',
  },
  {
    id: 13,
    title: 'Task Overview',
    date: new Date(2023, 7, 10),
    color: 'bg-blue-500',
  },
  {
    id: 14,
    title: 'Class Presentation',
    date: new Date(2023, 7, 13),
    color: 'bg-yellow-500',
  },
  {
    id: 15,
    title: 'Reunion with Friends',
    date: new Date(2023, 7, 12),
    color: 'bg-red-500',
  },
]

export default function MonthView({ date }: MonthViewProps) {
  const monthStart = startOfMonth(date)
  const monthEnd = endOfMonth(date)
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 })
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 })

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd })
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) =>
    days.slice(i * 7, (i + 1) * 7)
  )

  const getEventsForDay = (day: Date) => {
    return EVENTS.filter((event) => isSameDay(event.date, day))
  }

  return (
    <div className='bg-background h-full overflow-auto p-2 md:p-4'>
      <div className='bg-card border-border overflow-hidden rounded-lg border'>
        <div className='bg-card border-border grid grid-cols-7 border-b'>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div
              key={day}
              className='text-foreground border-border border-r p-2 text-center text-xs font-semibold last:border-r-0 md:p-4 md:text-base'
            >
              {day}
            </div>
          ))}
        </div>

        <div className='divide-border divide-y'>
          {weeks.map((week, weekIdx) => (
            <div
              key={weekIdx}
              className='divide-border grid grid-cols-7 divide-x'
            >
              {week.map((day, dayIdx) => {
                const dayEvents = getEventsForDay(day)
                const isCurrentMonth = isSameMonth(day, date)
                const isToday = isSameDay(day, new Date())

                return (
                  <div
                    key={dayIdx}
                    className={`min-h-20 p-1 md:min-h-32 md:p-2 ${
                      isCurrentMonth ? 'bg-card' : 'bg-muted'
                    } ${isToday ? 'bg-blue-50 dark:bg-blue-950' : ''}`}
                  >
                    <div
                      className={`mb-1 text-xs font-semibold md:text-sm ${
                        isToday
                          ? 'bg-primary text-primary-foreground flex h-5 w-5 items-center justify-center rounded-full text-xs md:h-6 md:w-6'
                          : isCurrentMonth
                            ? 'text-foreground'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {format(day, 'd')}
                    </div>
                    <div className='space-y-0.5 md:space-y-1'>
                      {dayEvents.slice(0, 1).map((event) => (
                        <div
                          key={event.id}
                          className={`truncate rounded px-1 py-0.5 text-xs text-white md:px-2 md:py-1 ${event.color}`}
                        >
                          {event.title}
                        </div>
                      ))}
                      {dayEvents.length > 1 && (
                        <div className='text-muted-foreground px-1 text-xs md:px-2'>
                          +{dayEvents.length - 1}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
