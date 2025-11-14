'use client'

import { format, startOfWeek, addDays, isSameDay } from 'date-fns'
import { useCalendarContext } from '../context/calendar-context'
import EventBlock from './event-block'
import { useState } from 'react'
import ViewScheduleModal from './ViewScheduleModal'

interface WeekViewProps {
  date: Date
}

export default function WeekView({ date }: WeekViewProps) {
  const { tasks = [] } = useCalendarContext()
  const weekStart = startOfWeek(date, { weekStartsOn: 0 })
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  const hours = Array.from({ length: 24 }, (_, i) => i)
  const [openViewDialog, setOpenViewDialog] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)

  const getEventsForDay = (day: Date) => {
    return tasks.filter((event) => isSameDay(event.date, day))
  }

  const timeToPixels = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return (hours + 1) * 60 + minutes
  }

  return (
    <div className='flex h-full overflow-hidden bg-white max-h-[calc(100vh-150px)]'>
      {/* Main scrollable container */}
      <div className='flex-1 overflow-y-auto'>
        {/* Static Header */}
        <div className='border-border bg-card sticky top-0 z-10 flex h-16 border-b'>
          {/* Time header spacer */}
          <div className='w-16 flex-shrink-0 border-[#EEEEEE] bg-[#FCFCFC] lg:w-20'></div>

          {/* Day headers */}
          <div className='flex flex-1 overflow-x-auto'>
            {weekDays.map((day, idx) => (
              <div
                key={idx}
                className='border-border min-w-[120px] flex-1 border-r px-2 py-2 md:px-4'
              >
                <div className='text-muted-foreground text-xs uppercase'>
                  {format(day, 'EEE')}
                </div>
                <div
                  className={`text-lg font-semibold md:text-xl ${isSameDay(day, new Date())
                    ? 'text-primary'
                    : 'text-foreground'
                    }`}
                >
                  {format(day, 'd')}
                </div>
              </div>
            ))}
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

            {/* Days grid */}
            <div className='flex flex-1'>
              {weekDays.map((day, idx) => (
                <div
                  key={idx}
                  className='border-border relative min-w-[120px] flex-1 border-r'
                >
                  {/* Time slot grid */}
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className='border-border relative h-16 border-b'
                    >
                      {hour !== hours[hours.length - 1] && (
                        <div className='border-border absolute inset-0 border-t opacity-20'></div>
                      )}
                    </div>
                  ))}

                  {/* Events overlay */}
                  <div className='pointer-events-none absolute inset-0 px-1 md:px-2'>
                    {getEventsForDay(day).map((event) => {
                      const startPixels = timeToPixels(event.start_time)
                      const endPixels = timeToPixels(event.end_time)
                      const height = Math.max(endPixels - startPixels, 60)

                      return (
                        <EventBlock
                          key={event.id}
                          event={{
                            category: '',
                            color: event.appointment_color || "#4DB251",
                            startTime: event.start_time,
                            endTime: event.end_time,
                            id: event.id,
                            title: event.title,
                          }}
                          onClick={(id) => {
                            setSelectedEventId(id)
                            setOpenViewDialog(true)
                          }}
                          top={startPixels}
                          height={height}
                          viewType='week'
                        />
                      )
                    })}
                  </div>
                </div>
              ))}

              <ViewScheduleModal
                open={openViewDialog}
                onClose={() => setOpenViewDialog(false)}
                appointmentId={selectedEventId}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
