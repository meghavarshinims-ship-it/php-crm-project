'use client'

import { CalendarEvent } from './calendar-event'
import type { EventWithPosition } from './daily-calendar-view'

interface TimeGridProps {
  events: EventWithPosition[]
  onEditEvent?: (event: any) => void
  onDeleteEvent?: (event: any) => void
}

export function TimeGrid({
  events,
  onDeleteEvent,
  onEditEvent,
}: TimeGridProps) {
  // Generate hours from 12 AM to 11 PM
  const hours = Array.from({ length: 24 }, (_, i) => i)

  const formatHour = (hour: number) => {
    if (hour === 0) return '12 AM'
    if (hour === 12) return '12 PM'
    if (hour < 12) return `${hour} AM`
    return `${hour - 12} PM`
  }

  // Convert time string to minutes from midnight
  const timeToMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }

  // Calculate event position and height
  const getEventStyle = (event: EventWithPosition) => {
    const startMinutes = timeToMinutes(event.startTime)
    const endMinutes = timeToMinutes(event.endTime)
    const durationMinutes = endMinutes - startMinutes

    // Each hour is 60px, so each minute is 1px
    const top = startMinutes
    // Minimum height of 60px for short events
    const height = Math.max(durationMinutes, 60)

    // Calculate width and left position based on column
    const widthPercent = 100 / event.totalColumns
    const leftPercent = (event.column * 100) / event.totalColumns

    return {
      top: `${top}px`,
      height: `${height}px`,
      width: `${widthPercent}%`,
      left: `${leftPercent}%`,
    }
  }

  return (
    <div className='relative flex'>
      {/* Time labels column */}
      <div className='border-border w-16 flex-shrink-0 border-r'>
        {hours.map((hour) => (
          <div key={hour} className='relative h-[60px]'>
            <div className='text-muted-foreground absolute -top-2 right-2 text-xs'>
              {formatHour(hour)}
            </div>
          </div>
        ))}
      </div>

      {/* Events column */}
      <div className='relative flex-1'>
        {/* Hour grid lines */}
        {hours.map((hour) => (
          <div key={hour} className='border-border h-[60px] border-b' />
        ))}

        {/* Events overlay */}
        <div className='absolute inset-0'>
          {events.map((event) => (
            <div
              key={event.id}
              className='absolute px-1'
              style={getEventStyle(event)}
            >
              <CalendarEvent
                event={event}
                onEditEvent={onEditEvent}
                onDeleteEvent={onDeleteEvent}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
