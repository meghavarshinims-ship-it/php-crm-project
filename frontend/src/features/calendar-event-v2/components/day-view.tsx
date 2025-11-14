'use client'

import { format } from 'date-fns'
import { useCalendarContext } from '../context/calendar-context'
import EventBlock from './event-block'
import ViewScheduleModal from './ViewScheduleModal'
import { useState } from 'react'

interface DayViewProps {
  date: Date
}

// const EVENTS = [
//   {
//     id: 1,
//     title: 'Weekly Report',
//     startTime: '07:30',
//     endTime: '08:00',
//     date: new Date(2025, 9, 30),
//     color: 'bg-blue-500',
//     category: 'Work',
//   },
//   {
//     id: 2,
//     title: 'Standup Call',
//     startTime: '07:45',
//     endTime: '08:30',
//     date: new Date(2023, 7, 9),
//     color: 'bg-blue-500',
//     category: 'Work',
//   },
//   {
//     id: 3,
//     title: 'Design Critique',
//     startTime: '09:00',
//     endTime: '11:00',
//     date: new Date(2023, 7, 9),
//     color: 'bg-yellow-500',
//     category: 'Education',
//   },
//   {
//     id: 4,
//     title: 'Design Class',
//     startTime: '10:20',
//     endTime: '11:50',
//     date: new Date(2023, 7, 8),
//     color: 'bg-yellow-500',
//     category: 'Education',
//   },
//   {
//     id: 5,
//     title: 'Breakfast',
//     startTime: '07:30',
//     endTime: '09:00',
//     date: new Date(2023, 7, 11),
//     color: 'bg-red-500',
//     category: 'Personal',
//   },
//   {
//     id: 6,
//     title: 'Go to Spa',
//     startTime: '10:50',
//     endTime: '11:50',
//     date: new Date(2023, 7, 10),
//     color: 'bg-yellow-500',
//     category: 'Personal',
//   },
//   {
//     id: 7,
//     title: 'Group-Work',
//     startTime: '10:00',
//     endTime: '12:00',
//     date: new Date(2023, 7, 11),
//     color: 'bg-yellow-500',
//     category: 'Work',
//   },
//   {
//     id: 8,
//     title: 'Prototyping',
//     startTime: '08:45',
//     endTime: '09:30',
//     date: new Date(2023, 7, 12),
//     color: 'bg-blue-500',
//     category: 'Work',
//   },
//   {
//     id: 9,
//     title: 'Lunch',
//     startTime: '10:30',
//     endTime: '11:30',
//     date: new Date(2023, 7, 12),
//     color: 'bg-red-500',
//     category: 'Personal',
//   },
//   {
//     id: 10,
//     title: 'Your Birthday',
//     startTime: '12:00',
//     endTime: '01:00',
//     date: new Date(2023, 7, 8),
//     color: 'bg-red-500',
//     category: 'Personal',
//   },
//   {
//     id: 11,
//     title: 'Meeting with Client',
//     startTime: '12:00',
//     endTime: '01:00',
//     date: new Date(2023, 7, 11),
//     color: 'bg-blue-500',
//     category: 'Work',
//   },
//   {
//     id: 12,
//     title: 'P2P Zoom',
//     startTime: '01:00',
//     endTime: '03:00',
//     date: new Date(2023, 7, 9),
//     color: 'bg-yellow-500',
//     category: 'Work',
//   },
//   {
//     id: 13,
//     title: 'Task Overview',
//     startTime: '01:30',
//     endTime: '02:30',
//     date: new Date(2023, 7, 10),
//     color: 'bg-blue-500',
//     category: 'Work',
//   },
//   {
//     id: 14,
//     title: 'Class Presentation',
//     startTime: '10:30',
//     endTime: '01:30',
//     date: new Date(2023, 7, 13),
//     color: 'bg-yellow-500',
//     category: 'Education',
//   },
//   {
//     id: 15,
//     title: 'Reunion with Friends',
//     startTime: '04:50',
//     endTime: '03:45',
//     date: new Date(2023, 7, 12),
//     color: 'bg-red-500',
//     category: 'Personal',
//   },
// ]

export default function DayView({ date }: DayViewProps) {
  const { tasks = [] } = useCalendarContext()
  const hours = Array.from({ length: 24 }, (_, i) => i)
  const [openViewDialog, setOpenViewDialog] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)

  console.log(tasks, '@tasks')
  const getEventsForDay = () => {
    return tasks?.filter(
      (event) =>
        event.date.getDate() === date.getDate() &&
        event.date.getMonth() === date.getMonth() &&
        event.date.getFullYear() === date.getFullYear()
    )
  }

  const timeToPixels = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return (hours + 1) * 60 + minutes
  }

  const dayEvents = getEventsForDay()

  return (
    <div className='flex h-full overflow-hidden bg-white max-h-[calc(100vh-150px)]'>
      {/* Combined time + events column */}
      <div className='flex-1 overflow-y-auto'>
        {/* Header */}
        <div className='border-border bg-card sticky top-0 z-10 flex h-16 border-b'>
          {/* Time header spacer */}
          <div className='w-16 flex-shrink-0 border-[#EEEEEE] bg-[#FCFCFC] lg:w-20'></div>
          {/* Date header */}
          <div className='flex-1 px-3 py-2 md:px-4'>
            <div className='text-muted-foreground text-xs uppercase md:text-sm'>
              {format(date, 'EEEE')}
            </div>
            <div className='text-foreground text-xl font-semibold md:text-2xl'>
              {format(date, 'MMM d, yyyy')}
            </div>
          </div>
        </div>

        {/* Scrollable content area */}
        <div className='overflow-x-auto'>
          <div className='relative flex min-w-full'>
            {/* Time column - sticky on horizontal scroll */}
            <div className='bg-card sticky left-0 z-1 w-16 flex-shrink-0 lg:w-20'>
              {hours.map((hour) => (
                <div
                  key={hour}
                  className='border-border text-muted-foreground h-16 border-r border-b px-1 py-1 text-right text-xs lg:px-2'
                >
                  {hour % 12 === 0 ? 12 : hour % 12} {hour >= 12 ? 'PM' : 'AM'}
                </div>
              ))}
            </div>

            {/* Events area */}
            <div className='relative min-w-[300px] flex-1'>
              {/* Time slot grid */}
              {hours.map((hour) => (
                <div
                  key={hour}
                  className='border-border relative h-16 border-b'
                >
                  <div className='border-border absolute inset-0 border-t opacity-20'></div>
                </div>
              ))}

              {/* Events overlay */}
              <div className='absolute inset-0 px-2 md:px-4'>
                <div className='flex'>
                  {dayEvents.map((event) => {
                    const startPixels = timeToPixels(event.start_time)
                    const endPixels = timeToPixels(event.end_time)
                    const height = Math.max(endPixels - startPixels, 30)

                    return (
                      <>
                        <EventBlock
                          key={event.id}
                          event={{
                            category: '',
                            color: event.appointment_color || event.color,
                            startTime: event.start_time,
                            endTime: event.end_time,
                            id: event.id,
                            title: event.title,
                          }}
                          top={startPixels}
                          height={height}
                          fullWidth
                          onClick={(id) => {
                            setSelectedEventId(id)
                            setOpenViewDialog(true)
                          }}
                        />

                        <ViewScheduleModal
                          open={openViewDialog}
                          onClose={() => setOpenViewDialog(false)}
                          appointmentId={selectedEventId}
                        />
                      </>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
