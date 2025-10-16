import { useState } from 'react'
import { format, formatDistanceToNow } from 'date-fns'
import { DialogTrigger } from '@radix-ui/react-dialog'
import {
  Bell,
  Calendar,
  Clock8,
  Link,
  PencilLine,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import type { Event } from './daily-calendar-view'

interface CalendarEventProps {
  event: Event & { meta?: any; [key: string]: any }
  onEditEvent?: (event: Event & { meta?: any; [key: string]: any }) => void
  onDeleteEvent?: (event: Event & { meta?: any; [key: string]: any }) => void
}

export function CalendarEvent({
  event,
  onDeleteEvent,
  onEditEvent,
}: CalendarEventProps) {
  const [isOpen, setIsOpen] = useState(false)
  // Format time for display
  const formatTime = (time: string) => {
    console.log(time, '@time')
    const [hours, minutes] = time.split(':').map(Number)
    const period = hours >= 12 ? 'PM' : 'AM'
    const displayHours = hours % 12 || 12
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`
  }

  // Calculate if event is small (less than 45 minutes)
  const timeToMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }

  const duration = timeToMinutes(event.endTime) - timeToMinutes(event.startTime)
  const isSmallEvent = duration < 45

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <div
          className={cn(
            'group border-primary h-full w-max cursor-pointer overflow-hidden rounded-md border-l-4 px-2 py-1 transition-all hover:shadow-md',
            event.color,
            'bg-opacity-90 hover:bg-opacity-100'
          )}
          style={{
            color: event?.meta?.calendar?.meeting_colour,
            borderColor: event?.meta?.calendar?.meeting_colour,
          }}
        >
          <div className='flex h-full flex-col'>
            <div
              className={cn(
                'font-medium',
                isSmallEvent ? 'text-xs' : 'text-sm'
              )}
            >
              <span
                className={cn(
                  'text-balance',
                  isSmallEvent ? 'line-clamp-1' : 'line-clamp-2'
                )}
              >
                {event?.meta?.appointment_title ||
                  event?.meta?.calendar?.name ||
                  ''}
              </span>
            </div>
            {isSmallEvent && (
              <div className='mt-0.5 text-xs'>
                {formatTime(event.startTime)} - {formatTime(event.endTime)}
              </div>
            )}
            {/* {isSmallEvent && (
          <div className='mt-0.5 text-xs'>{formatTime(event.startTime)}</div>
        )} */}
          </div>
        </div>
      </DialogTrigger>

      <DialogContent hideClose className='max-w-md space-y-4 rounded-2xl p-4'>
        <div className='space-y-2 p-2'>
          {/* Header */}
          <div className='flex items-center gap-2'>
            <div className='flex-1 text-xl font-bold'>
              {event.meta?.appointment_title}
            </div>
            <div>
              <Button
                variant={'ghost'}
                size={'icon'}
                onClick={async () => {
                  await onEditEvent?.(event)
                  setIsOpen(false)
                }}
              >
                <PencilLine color='#A4A7AE' />
              </Button>
            </div>
            <div>
              <Button
                variant={'ghost'}
                size={'icon'}
                onClick={async () => {
                  await onDeleteEvent?.(event)
                  setIsOpen(false)
                }}
              >
                <Trash2 color='#A4A7AE' />
              </Button>
            </div>
            <div className='ml-2'>
              <Button
                variant={'ghost'}
                size={'icon'}
                onClick={() => setIsOpen(false)}
              >
                <XCircle color='#A4A7AE' />
              </Button>
            </div>
          </div>
          {/* Date */}
          <div>
            <span className='flex items-center gap-1 text-sm font-semibold'>
              <Calendar className='h-4 w-4' color='#A4A7AE' />
              {format(new Date(event.meta?.start_time), 'EEEE, MMMM d, yyyy')}
            </span>
          </div>
          {/* Time */}
          <div>
            <span className='flex items-center gap-1 text-sm font-semibold'>
              <Clock8 className='h-4 w-4' color='#A4A7AE' />
              {format(new Date(event.meta?.start_time), 'h:mm a')} -{' '}
              {format(new Date(event.meta?.end_time), 'h:mm a')}
            </span>
          </div>
          {/* Meeting Link */}
          {event.meta?.calendar?.custom_url && (
            <div className='flex items-center gap-1'>
              <Link className='h-4 w-4' color='#A4A7AE' />
              <a
                href={event.meta?.calendar?.custom_url.toString()}
                target='_blank'
                rel='noreferrer'
                className='text-sm font-semibold'
              >
                {event.meta?.calendar?.custom_url.toString()}
              </a>
            </div>
          )}
          {/* Notification Time */}
          <div className='flex items-center gap-1 text-sm font-semibold'>
            <Bell className='h-4 w-4' color='#A4A7AE' />
            {formatDistanceToNow(new Date(event.meta?.start_time), {
              addSuffix: true,
            })}
          </div>
          {/* Attendees */}
          {event?.attendees && event?.attendees?.length > 0 && (
            <div className='flex items-center gap-1 text-sm font-semibold'>
              <Users className='h-4 w-4' color='#A4A7AE' />
              <span>{event?.meta?.attendees?.join(', ')}</span>
            </div>
          )}
          {/* Description */}
          <div>
            <p className='text-muted-foreground w-md text-sm text-wrap'>
              {event.meta?.additional_info}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
