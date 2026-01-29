'use client'

import { format, startOfWeek, addDays, isSameDay } from 'date-fns'
import { useCalendarContext } from '../context/calendar-context'
import EventBlock from './event-block'
import { useState } from 'react'
import ViewScheduleModal from './ViewScheduleModal'
import AddScheduleModal from './AddScheduleModal'

interface WeekViewProps {
  date: Date
}

export default function WeekView({ date }: WeekViewProps) {
  const { tasks = [], isLoading } = useCalendarContext()
  const weekStart = startOfWeek(date, { weekStartsOn: 0 })
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const hours = Array.from({ length: 24 }, (_, i) => i)

  const [openViewDialog, setOpenViewDialog] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [openAddDialog, setOpenAddDialog] = useState(false)
  const [selectedDateForAdd, setSelectedDateForAdd] = useState<Date | null>(null)

  const handleAddClick = (day: Date) => {
    setSelectedDateForAdd(day)
    setOpenAddDialog(true)
  }

  const normalizeToHHmm = (input: string): string => {
    const trimmed = input.trim()
    if (/^\d{1,2}:\d{2}$/.test(trimmed)) return trimmed
    const part =
      trimmed.split(' ').find((p) => p.includes(':')) ||
      trimmed.split('T').find((p) => p.includes(':')) ||
      trimmed
    return part.slice(0, 5)
  }

  const toMinutes = (t: string) => {
    const [h, m] = normalizeToHHmm(t).split(':').map(Number)
    return (h || 0) * 60 + (m || 0)
  }

  const arrangeEvents = (events: any[]) => {
    const positioned: any[] = []

    events.forEach((event: any) => {
      const eStart = toMinutes(event.start_time)
      const eEnd = toMinutes(event.end_time)

      const sameTime = positioned.filter((e) => {
        const s = toMinutes(e.start_time)
        const en = toMinutes(e.end_time)
        return !(en <= eStart || s >= eEnd)
      })

      let col = 0
      const usedCols = sameTime.map((e) => e.col)
      while (usedCols.includes(col)) col++

      positioned.push({
        ...event,
        col,
        _range: `${eStart}-${eEnd}`,
      })
    })

    positioned.forEach((ev) => {
      const evStart = toMinutes(ev.start_time)
      const evEnd = toMinutes(ev.end_time)
      ev.groupSize = Math.max(
        ...positioned
          .filter((e) => {
            const s = toMinutes(e.start_time)
            const en = toMinutes(e.end_time)
            return !(en <= evStart || s >= evEnd)
          })
          .map((e) => e.col + 1),
      )
    })

    return positioned
  }

  const getEventsForDay = (day: Date) => {
    return tasks.filter((event) => {
      if (!event?.date) return false

      const evDate = new Date(String(event.date)) // Already has date in API

      return (
        evDate.getDate() === day.getDate() &&
        evDate.getMonth() === day.getMonth() &&
        evDate.getFullYear() === day.getFullYear()
      )
    })
  }

  const timeToPixels = (time: string) => {
    const [h, m] = time.split(':').map(Number)
    return (h * 60 + m) * (64 / 60)
  }

  if (isLoading) {
    return (
      <div className="h-full overflow-auto max-h-[calc(100vh-150px)] p-3 rounded-0">
        <div className="bg-card border-border overflow-hidden rounded-lg border shadow-sm">
          <div className="grid grid-cols-7 gap-[1px] bg-border p-3">
            {Array.from({ length: 42 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse bg-muted/10 h-[110px] rounded-md p-2 space-y-2"
              >
                <div className="w-6 h-4 bg-muted/100 rounded" />
                <div className="w-full h-5 bg-muted/100 rounded" />
                <div className="w-3/4 h-5 bg-muted/100 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className='flex h-full overflow-hidden bg-white max-h-[calc(100vh-178px)]'>
      <div className='flex-1 overflow-auto'>
        {/* Header */}
        <div className='border-border bg-card sticky top-0 z-10 flex h-16 border-b'>
          <div className='w-16 flex-shrink-0 bg-[#FCFCFC] border-r'></div>
          <div className='flex flex-1 overflow-x-auto'>
            {weekDays.map((day, idx) => (
              <div key={idx} className='flex-1 px-2 py-2 md:px-4 border-r'>
                <div className='text-muted-foreground text-xs uppercase'>
                  {format(day, 'EEE')}
                </div>
                <div
                  className={`text-lg font-semibold md:text-xl ${isSameDay(day, new Date()) ? 'text-primary' : 'text-foreground'
                    }`}
                >
                  {format(day, 'd')}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Grid & events */}
        <div className='overflow-x-auto'>
          <div className='relative flex min-w-full'>
            {/* Time column */}
            <div className='sticky left-0 z-10 w-16 flex-shrink-0 bg-card border-r'>
              {hours.map((hour) => (
                <div
                  key={hour}
                  className='h-16 border-b text-muted-foreground text-xs text-right px-1 py-1 lg:px-2'
                >
                  {hour % 12 === 0 ? 12 : hour % 12} {hour >= 12 ? 'PM' : 'AM'}
                </div>
              ))}
            </div>

            {/* Week columns */}
            <div className='flex flex-1'>
              {weekDays.map((day, idx) => {
                const raw = getEventsForDay(day)
                const positioned = arrangeEvents(raw)

                return (
                  <div key={idx} className='relative flex-1 border-r' onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect()
                    const y = e.clientY - rect.top
                    const hour = Math.floor(y / 60)     // because each slot = 60px = 1 hour
                    const newDate = new Date(day)
                    newDate.setHours(hour, 0, 0, 0)
                    handleAddClick(newDate)
                  }}
                  >
                    {hours.map((hour) => (
                      <div key={hour} className='h-16 border-b relative'>
                        <div className='absolute inset-0 border-t opacity-20'></div>
                      </div>
                    ))}

                    {/* Events */}
                    <div className='absolute inset-0 px-1 md:px-2 pointer-events-none'>
                      {positioned.map((event) => {
                        const startPixels = timeToPixels(event.start_time)
                        const endPixels = timeToPixels(event.end_time)
                        const height = endPixels - startPixels
                        const showTime = height > 35;

                        const columnWidth = 100 / event.groupSize
                        const leftOffset = columnWidth * event.col

                        return (
                          <EventBlock
                            key={event.id}
                            event={{
                              id: event.id,
                              title: event.title,
                              startTime: event.start_time,
                              endTime: event.end_time,
                              color: event.appointment_color || '#4DB251',
                              category: event.meta?.meeting_location || '',
                              appointment_source: event.meta?.appointment_source,
                            }}
                            onClick={(id, e) => {
                              e.stopPropagation();
                              setSelectedEventId(id)
                              setOpenViewDialog(true)
                            }}
                            top={startPixels}
                            height={height}
                            viewType='week'
                            fullWidth={false}
                            showTime={showTime}
                            style={{
                              display: 'block',
                              position: 'absolute',
                              left: `${leftOffset}%`,
                              width: `${columnWidth}%`,
                            }}
                          />
                        )
                      })}
                    </div>
                  </div>
                )
              })}

              <ViewScheduleModal
                open={openViewDialog}
                onClose={() => setOpenViewDialog(false)}
                appointmentId={selectedEventId}
                onReset={() => { }}
              />

              <AddScheduleModal
                open={openAddDialog}
                onClose={() => setOpenAddDialog(false)}
                selectedDate={selectedDateForAdd}
                onReset={() => { }}
                onSaveSuccess={(id) => {
                  setSelectedEventId(String(id))
                  setOpenViewDialog(true)
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
