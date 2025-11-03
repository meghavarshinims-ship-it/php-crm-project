'use client'

//import { Link, Share, Video } from 'lucide-react'
import { useState } from 'react'
import { format, formatDistanceToNow } from 'date-fns'
import {
  Bell,
  Calendar,
  Check,
  Clock8,
  Copy,
  Link,
  PencilLine,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
//import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { DeleteConfirmDialog } from '../media-storage/components/delete-confirm-dialog'
import { useDeleteAppointment } from './hooks/useDeleteAppointment'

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
  onEditEvent: (event: CalendarEvent) => void
}

export function CalendarDay({
  dayNumber,
  isCurrentMonth,
  events,
  isToday,
  onEditEvent,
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
          <Event key={event.id} event={event} onEditEvent={onEditEvent} />
        ))}

        {events.length > 1 && (
          <Popover>
            <PopoverTrigger className='text-xs'>
              +{events.length - 1} More
            </PopoverTrigger>
            <PopoverContent className='border-primary w-[300px] p-2'>
              <div className='space-y-2'>
                {events.map((event) => (
                  <Event
                    key={event.id}
                    event={event}
                    onEditEvent={onEditEvent}
                  />
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  )
}

const Event = ({
  event,
  onEditEvent,
}: {
  event: CalendarEvent
  onEditEvent: (event: CalendarEvent) => void
}) => {
  const [open, setOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  const { mutateAsync, isPending: isLoadingDelete } = useDeleteAppointment()

  const handleDelete = async () => {
    if (!selectedEvent) return
    await mutateAsync(selectedEvent?.id as any)
    setDeleteConfirmOpen(false)
    setOpen(false)
    setSelectedEvent(null)
  }

  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    const textToCopy = `${window.location.origin}${event.meta?.calendar?.custom_url?.toString()}`
    navigator.clipboard.writeText(textToCopy)
    toast.success('Link copied to clipboard', { duration: 2000 })
    setCopied(true)

    // Reset icon after 2 seconds
    setTimeout(() => setCopied(false), 2000)
  }

  console.log(event?.meta?.calendar?.meeting_colour)

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <div
          key={event.id}
          className='cursor-pointer space-y-1 p-2'
          // onClick={(e) => {
          //   e.stopPropagation()
          //   e.preventDefault()
          //   console.log('Event clicked', event)
          // }}
        >
          {event.type === 'blocked' ? (
            <div className='text-sm font-medium text-pink-700'>
              {event.title}
            </div>
          ) : (
            <div>
              <PopoverTrigger
                asChild
                className={`text-[${event?.meta?.calendar?.meeting_colour}] truncate text-xs font-medium`}
              >
                <div
                  className={`border-[${event?.meta?.calendar?.meeting_colour}] flex items-center gap-1 rounded-[4px] border-l-4 bg-[${event?.meta?.calendar?.meeting_colour}] p-1`}
                  style={{
                    color: event?.meta?.calendar?.meeting_colour,
                    borderColor: event?.meta?.calendar?.meeting_colour,
                    backgroundColor: `${event?.meta?.calendar?.meeting_colour}20`,
                  }}
                >
                  {/* <Video className='stroke-primary h-4 w-4' /> */}
                  <span
                    className={`w-[70%] text-[${event?.meta?.calendar?.meeting_colour}] flex-1 overflow-hidden text-ellipsis whitespace-nowrap`}
                  >
                    {event?.meta?.appointment_title ||
                      event?.meta?.calendar?.name}
                  </span>

                  <span>
                    <Link
                      className={`stroke-primary h-4 w-4 bg-[${event?.meta?.calendar?.meeting_colour}] p-1`}
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `${window.location.origin}${event.meta?.calendar?.custom_url?.toString()}`
                        )
                        toast.success('Link copied to clipboard', {
                          duration: 2000,
                        })
                      }}
                    />
                  </span>
                </div>
              </PopoverTrigger>
              {event.time && (
                <div className='text-muted-foreground text-xs'>
                  {event.time}
                </div>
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
                        <PopoverContent className='border-primary w-[150px] p-2'>
                          <div className='space-y-2'>
                            {event.attendees.slice(1).map((user, i) => (
                              <div
                                key={i}
                                className='text-muted-foreground text-xs'
                              >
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
            </div>
          )}
        </div>

        <PopoverContent className='border-primary w-auto p-2'>
          <div className='space-y-2 p-2'>
            {/* Header */}
            <div className='flex items-center gap-2'>
              <div className='flex-1 text-xl font-bold'>
                {' '}
                {event?.meta?.appointment_title || event?.meta?.calendar?.name}
              </div>
              <div>
                <Button
                  variant={'ghost'}
                  size={'icon'}
                  onClick={() => {
                    onEditEvent(event)
                  }}
                >
                  <PencilLine color='#A4A7AE' />
                </Button>
              </div>
              <div>
                <Button
                  variant={'ghost'}
                  size={'icon'}
                  onClick={() => {
                    setSelectedEvent(event)
                    setDeleteConfirmOpen(true)
                  }}
                >
                  <Trash2 color='#A4A7AE' />
                </Button>
              </div>
              <div className='ml-2'>
                <Button
                  variant={'ghost'}
                  size={'icon'}
                  onClick={() => setOpen(false)}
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
                <button
                  className='flex items-center gap-1 rounded bg-blue-500 px-2 py-1 text-sm font-semibold text-white hover:bg-gray-200'
                  onClick={() => {
                    const url = event.meta?.calendar?.custom_url?.toString()
                    if (url) window.open(url, '_blank', 'noreferrer')
                  }}
                >
                  Join Meet
                </button>

                <button onClick={handleCopy} className='p-1'>
                  {copied ? (
                    <Check size={16} color='green' />
                  ) : (
                    <Copy size={16} color='black' />
                  )}
                </button>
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
                <span>{event?.attendees?.join(', ')}</span>
              </div>
            )}
            {/* Description */}
            <div>
              {/* <p className='text-muted-foreground w-md text-sm text-wrap'>
                {event.meta?.additional_info}
              </p> */}
              <p
                className='text-muted-foreground w-md text-sm text-wrap'
                dangerouslySetInnerHTML={{
                  __html: event.meta?.additional_info || '',
                }}
              ></p>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      <DeleteConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        onConfirm={handleDelete}
        isLoading={isLoadingDelete}
        title='Delete Appointment'
      />
    </>
  )
}
