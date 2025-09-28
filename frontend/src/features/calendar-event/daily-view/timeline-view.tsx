import React, { useState, useEffect } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  Users,
  Video,
} from 'lucide-react'

// Type definitions
interface CalendarEvent {
  id: number
  title: string
  startTime: string
  endTime: string
  type: 'meeting' | 'video' | 'workshop' | 'break'
  attendees: number
  color: string
}

interface EventPosition {
  top: string
  height: string
}

const DayCalendar: React.FC = () => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date())
  const [events, setEvents] = useState<CalendarEvent[]>([
    {
      id: 1,
      title: 'Team Standup',
      startTime: '09:00',
      endTime: '09:30',
      type: 'meeting',
      attendees: 8,
      color: 'bg-blue-500',
    },
    {
      id: 2,
      title: 'Project Review with Client',
      startTime: '10:30',
      endTime: '11:30',
      type: 'video',
      attendees: 5,
      color: 'bg-purple-500',
    },
    {
      id: 3,
      title: 'Lunch Break',
      startTime: '12:00',
      endTime: '13:00',
      type: 'break',
      attendees: 0,
      color: 'bg-green-500',
    },
    {
      id: 4,
      title: 'Design Workshop',
      startTime: '14:00',
      endTime: '15:30',
      type: 'workshop',
      attendees: 12,
      color: 'bg-orange-500',
    },
    {
      id: 5,
      title: '1:1 with Manager',
      startTime: '16:00',
      endTime: '16:30',
      type: 'meeting',
      attendees: 2,
      color: 'bg-red-500',
    },
  ])

  const hours: number[] = Array.from({ length: 24 }, (_, i) => i)

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatTime = (hour: number): string => {
    const period = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour
    return `${displayHour}:00 ${period}`
  }

  const goToPreviousDay = (): void => {
    const prevDay = new Date(currentDate)
    prevDay.setDate(prevDay.getDate() - 1)
    setCurrentDate(prevDay)
  }

  const goToNextDay = (): void => {
    const nextDay = new Date(currentDate)
    nextDay.setDate(nextDay.getDate() + 1)
    setCurrentDate(nextDay)
  }

  const goToToday = (): void => {
    setCurrentDate(new Date())
  }

  const timeToMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }

  const getEventPosition = (event: CalendarEvent): EventPosition => {
    const startMinutes = timeToMinutes(event.startTime)
    const endMinutes = timeToMinutes(event.endTime)
    const duration = endMinutes - startMinutes

    // Each hour is 60px, so each minute is 1px
    const top = startMinutes
    const height = duration

    return { top: `${top}px`, height: `${height}px` }
  }

  const getEventIcon = (type: CalendarEvent['type']) => {
    switch (type) {
      case 'video':
        return <Video size={14} />
      case 'meeting':
        return <Users size={14} />
      case 'workshop':
        return <Users size={14} />
      case 'break':
        return <Clock size={14} />
      default:
        return <Clock size={14} />
    }
  }

  const getCurrentTimePosition = (): number => {
    const now = new Date()
    return now.getHours() * 60 + now.getMinutes()
  }

  return (
    <div className='flex h-screen flex-col bg-gray-50'>
      {/* Calendar Body */}
      <div className='flex-1 overflow-hidden'>
        <div className='h-full overflow-y-auto'>
          <div className='relative' style={{ height: '1440px' }}>
            {hours.map((hour: number) => (
              <div
                key={hour}
                className='absolute right-0 left-0 border-t border-gray-200'
                style={{ top: `${hour * 60}px`, height: '60px' }}
              >
                <div className='flex'>
                  <div className='w-20 border-r border-gray-200 bg-gray-50 p-2 text-sm text-gray-500'>
                    {formatTime(hour)}
                  </div>
                  <div className='relative flex-1'>
                    {/* Half-hour line */}
                    <div className='absolute top-6 right-0 left-0 border-t border-gray-100'></div>
                  </div>
                </div>
              </div>
            ))}
            {/* Events */}
            <div className='absolute right-0 left-20'>
              {events.map((event: CalendarEvent) => {
                const position = getEventPosition(event)
                return (
                  <div
                    key={event.id}
                    className={`absolute right-2 left-2 ${event.color} cursor-pointer rounded-lg p-3 text-white shadow-md transition-shadow hover:shadow-lg`}
                    style={position}
                  >
                    <div className='flex items-start justify-between'>
                      <div className='min-w-0 flex-1'>
                        <div className='mb-1 flex items-center space-x-2'>
                          {getEventIcon(event.type)}
                          <h3 className='truncate text-sm font-medium'>
                            {event.title}
                          </h3>
                        </div>
                        <p className='text-xs opacity-90'>
                          {event.startTime} - {event.endTime}
                        </p>
                        {event.attendees > 0 && (
                          <p className='mt-1 text-xs opacity-75'>
                            {event.attendees} attendees
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            {/* Current time indicator */}
            <div
              className='absolute right-0 left-0 z-10'
              style={{ top: `${getCurrentTimePosition()}px` }}
            >
              <div className='flex items-center'>
                <div className='flex w-20 justify-end pr-2'>
                  <div className='h-3 w-3 rounded-full bg-red-500'></div>
                </div>
                <div className='h-0.5 flex-1 bg-red-500'></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DayCalendar
