'use client'

import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

interface CalendarEvent {
  id: string
  title: string
  time?: string
  attendees?: string[]
  type: 'meeting' | 'event' | 'blocked'
  color?: string
}

interface CalendarDayProps {
  date: Date
  dayNumber: number
  isCurrentMonth: boolean
  events: CalendarEvent[]
  isToday: boolean
}

export function CalendarDay({
  date,
  dayNumber,
  isCurrentMonth,
  events,
  isToday,
}: CalendarDayProps) {
  const hasEvents = events.length > 0
  const blockedEvent = events.find((e) => e.type === 'blocked')

  return (
    <div
      className={cn(
        'border-border relative min-h-[120px] border-r border-b p-2',
        !isCurrentMonth && 'bg-muted/20',
        blockedEvent && 'bg-pink-100',
        'hover:bg-muted/40 transition-colors'
      )}
    >
      {/* Day Number */}
      <div className='mb-2 flex items-center justify-between'>
        <span
          className={cn(
            'text-sm font-medium',
            !isCurrentMonth && 'text-muted-foreground',
            isToday &&
              'flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs text-white'
          )}
        >
          {dayNumber}
        </span>
      </div>

      {/* Events */}
      <div className='space-y-1'>
        {!hasEvents && isCurrentMonth && (
          <div className='text-muted-foreground text-xs'>No Events</div>
        )}

        {events.map((event) => (
          <div key={event.id} className='space-y-1'>
            {event.type === 'blocked' ? (
              <div className='text-sm font-medium text-pink-700'>
                {event.title}
              </div>
            ) : (
              <>
                {event.title === 'New Lead' && (
                  <div className='text-muted-foreground mb-1 text-xs'>
                    Suhal and 2 more
                  </div>
                )}

                <div className='flex items-center gap-1'>
                  <div className='h-2 w-2 flex-shrink-0 rounded-full bg-blue-500' />
                  <span className='truncate text-xs font-medium text-blue-600'>
                    {event.title}
                  </span>
                </div>

                {event.time && (
                  <div className='text-muted-foreground text-xs'>
                    {event.time}
                  </div>
                )}

                {event.attendees && (
                  <div className='flex items-center gap-1'>
                    <div className='flex -space-x-1'>
                      {event.attendees.slice(0, 2).map((_, i) => (
                        <Avatar key={i} className='h-4 w-4 border border-white'>
                          <AvatarFallback className='text-xs'>
                            {String.fromCharCode(65 + i)}
                          </AvatarFallback>
                        </Avatar>
                      ))}
                    </div>
                    {event.attendees.length > 2 && (
                      <span className='text-muted-foreground text-xs'>
                        +{event.attendees.length - 2}
                      </span>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
