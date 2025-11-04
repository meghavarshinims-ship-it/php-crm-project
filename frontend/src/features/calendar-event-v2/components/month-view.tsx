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
  parse,
} from 'date-fns'
import { useCalendarContext } from '../context/calendar-context'
import { getEventColors } from '../helper'

interface MonthViewProps {
  date: Date
}

export default function MonthView({ date }: MonthViewProps) {
  const { tasks = [] } = useCalendarContext()
  const monthStart = startOfMonth(date)
  const monthEnd = endOfMonth(date)
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 })
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 })

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd })
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) =>
    days.slice(i * 7, (i + 1) * 7)
  )

  const getEventsForDay = (day: Date) => {
    return tasks.filter((event) => isSameDay(event.date, day))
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

                console.log(dayEvents)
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
                      {dayEvents.slice(0, 1).map((event) => {
                        const colors = getEventColors(event.color)
                        const parseTime = (timeStr: string) => {
                          const time = parse(timeStr, 'HH:mm', new Date())

                          return format(time, 'h:mm a')
                        }
                        return (
                          <div
                            key={event.id}
                            className={`flex truncate rounded px-1 py-0.5 text-xs text-white md:px-2 md:py-1`}
                            style={{
                              background: colors.bg,
                              border: colors.border,
                              color: colors.text,
                            }}
                          >
                            <div className='flex-1 truncate'>{event.title}</div>
                            <div>{parseTime(event.start_time)}</div>
                          </div>
                        )
                      })}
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
