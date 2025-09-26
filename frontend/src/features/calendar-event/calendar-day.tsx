'use client'

//import { Link, Share, Video } from 'lucide-react'
import { Link,Video } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
//import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

interface CalendarEvent {
  id: string
  title: string
  time?: string
  attendees?: string[]
  type: 'meeting' | 'event' | 'blocked'
  color?: string
  meta?: any
}

interface CalendarDayProps {
  date: Date
  dayNumber: number
  isCurrentMonth: boolean
  events: CalendarEvent[]
  isToday: boolean
}

export function CalendarDay({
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

        {events.slice(0, 1).map((event) => (
          <Event key={event.id} event={event} />
        ))}

        {events.length > 1 && (
          <Popover>
            <PopoverTrigger className='text-xs'>
              {' '}
              +{events.length - 1} More
            </PopoverTrigger>
            <PopoverContent className='w-auto'>
              <div className='space-y-2'>
                {events.slice(1).map((event) => (
                  <Event key={event.id} event={event} />
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  )
}

const Event = ({ event }: { event: CalendarEvent }) => (
  <div key={event.id} className='space-y-1 p-2'>
    {event.type === 'blocked' ? (
      <div className='text-sm font-medium text-pink-700'>{event.title}</div>
    ) : (
      <>
        {event.title === 'New Lead' && (
          <div className='text-muted-foreground mb-1 text-xs'>
            {event.attendees?.map((user) => <div>{user}</div>)}
          </div>
        )}

        <div className='border-primary flex items-center gap-1 rounded-[4px] border-l-4 bg-[#F0F1FE] p-1'>
          <Video className='stroke-primary h-4 w-4' />
          <span className='text-primary truncate text-xs font-medium'>
            {event.title}
          </span>
          <span>
            <Link
              className='stroke-primary h-4 w-4 bg-[#FFFFFF] p-1'
              onClick={() => {
                navigator.clipboard.writeText(
                  `${window.location.origin}${event.meta?.calendar?.custom_url?.toString()}`
                )
                toast.success('Link copied to clipboard', { duration: 2000 })
              }}
            />
          </span>
        </div>

        {event.time && (
          <div className='text-muted-foreground text-xs'>{event.time}</div>
        )}

        {event.attendees && (
          <div className='flex items-center gap-1'>
            <div className='flex gap-1'>
              {event.attendees.slice(0, 1).map((user, i) => (
                <span key={i} className='text-primary text-xs'>
                  {user?.split(' ')[0] ?? ''}
                </span>
              ))}

              {event.attendees.length > 1 && (
                <Popover>
                  <PopoverTrigger className='text-muted-foreground cursor-pointer text-xs'>
                    and more
                  </PopoverTrigger>
                  <PopoverContent className='w-auto'>
                    <div className='space-y-2'>
                      {event.attendees.slice(1).map((user, i) => (
                        <div key={i} className='text-muted-foreground text-xs'>
                          {user}
                        </div>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
              )}
            </div>
            {event.attendees.length > 2 && (
              <span className='text-primary text-xs'>
                +{event.attendees.length - 2}
              </span>
            )}
          </div>
        )}
      </>
    )}
  </div>
)
