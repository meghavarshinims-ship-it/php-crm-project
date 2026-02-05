'use client'

import { format } from 'date-fns'
import { useCalendarContext } from '../context/calendar-context'
import EventBlock from './event-block'
import ViewScheduleModal from './ViewScheduleModal'
import { useState } from 'react'
import AddScheduleModal from './AddScheduleModal'

interface DayViewProps {
  date: Date
}

export default function DayView({ date }: DayViewProps) {
  const { tasks = [], isLoading } = useCalendarContext()
  const hours = Array.from({ length: 24 }, (_, i) => i)
  const [openViewDialog, setOpenViewDialog] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)

  const [hoverGroup, setHoverGroup] = useState<string | null>(null)
  const [openAddDialog, setOpenAddDialog] = useState(false)
  const [selectedDateForAdd, setSelectedDateForAdd] = useState<Date | null>(null)

  const handleAddClick = (hour: number) => {
    const newDate = new Date(date)
    newDate.setHours(hour, 0, 0, 0)
    setSelectedDateForAdd(newDate)
    setOpenAddDialog(true)
  }

  const getEventsForDay = () => {
    return tasks?.filter((event: any) => {
      // 1️⃣ if context already gave us a Date
      let evDate: Date | null = null

      if (event.date instanceof Date) {
        evDate = event.date
      } else if (event.start_time) {
        // 2️⃣ try to derive date from start_time string
        //    handles "YYYY-MM-DD HH:mm" / "YYYY-MM-DDTHH:mm" etc.
        const raw = String(event.start_time).trim()
        const guess = raw.includes('T') ? raw : raw.replace(' ', 'T')
        const d = new Date(guess)
        if (!isNaN(d.getTime())) evDate = d
      }

      if (!evDate || isNaN(evDate.getTime())) return false

      return (
        evDate.getDate() === date.getDate() &&
        evDate.getMonth() === date.getMonth() &&
        evDate.getFullYear() === date.getFullYear()
      )
    })
  }

  const normalizeToHHmm = (input: string): string => {
    if (!input) return '00:00'
    const trimmed = input.trim()

    // already "HH:mm"
    if (/^\d{1,2}:\d{2}$/.test(trimmed)) return trimmed

    // from "YYYY-MM-DD HH:mm" or "YYYY-MM-DDTHH:mm"
    const timePart =
      trimmed.split(' ').find((p) => p.includes(':')) ||
      trimmed.split('T').find((p) => p.includes(':')) ||
      trimmed

    return timePart.slice(0, 5) // first 5 chars "HH:mm"
  }

  const timeToPixels = (time: string) => {
    const normalized = normalizeToHHmm(time)
    const [hStr, mStr] = normalized.split(':')
    const h = Number(hStr) || 0
    const m = Number(mStr) || 0
    // return (h + 1) * 60 + m
    return (h * 60 + m) * (64 / 60)

  }

  const dayEvents = getEventsForDay()

  // 🔥 Core logic: Arrange overlapping events into columns
  const arrangeEvents = (events: any[]) => {
    let positioned: any[] = []

    events.forEach(event => {
      let overlapGroup = positioned.filter(e =>
        !(e.end_time <= event.start_time || e.start_time >= event.end_time)
      )

      let col = 0
      const usedCols = overlapGroup.map(e => e.col)
      while (usedCols.includes(col)) col++

      positioned.push({
        ...event,
        col,
        groupSize: Math.max(col + 1, ...overlapGroup.map(ev => ev.groupSize || 1)),
        _groupId: `G-${event.start_time}-${event.end_time}` // grouping ID
      })
    })

    positioned.forEach(ev => {
      ev.groupSize = Math.max(
        ...positioned
          .filter(e => !(e.end_time <= ev.start_time || e.start_time >= ev.end_time))
          .map(e => e.col + 1)
      )
    })

    return positioned
  }

  const arrangedEvents = arrangeEvents(dayEvents)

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
      <div className='flex-1 overflow-y-auto'>
        <div className='border-border bg-card sticky top-0 z-10 flex h-16 border-b'>
          <div className='w-16 flex-shrink-0 border-[#EEEEEE] bg-[#FCFCFC] lg:w-20'></div>
          <div className='flex-1 px-3 py-2 md:px-4'>
            <div className='text-muted-foreground text-xs uppercase md:text-sm'>
              {format(date, 'EEEE')}
            </div>
            <div className='text-foreground text-xl font-semibold md:text-2xl'>
              {format(date, 'MMM d, yyyy')}
            </div>
          </div>
        </div>

        <div className='overflow-x-auto'>
          <div className='relative flex min-w-full'>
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

            <div className='relative min-w-[300px] flex-1'>
              {hours.map((hour) => (
                <div
                  className='border-border relative h-16 border-b cursor-pointer'
                  onClick={() => handleAddClick(hour)}
                >
                  <div className='border-border absolute inset-0 border-t opacity-20'></div>
                </div>
              ))}

              <div className='absolute inset-0 px-2 md:px-4 pointer-events-none'>
                <div className='flex'>
                  {arrangedEvents.map((event) => {
                    const startPixels = timeToPixels(event.start_time)
                    const endPixels = timeToPixels(event.end_time)
                    // const height = Math.max(endPixels - startPixels, 46)
                    const height = endPixels - startPixels
                    const showTime = height > 35;

                    const widthPercent = 100 / event.groupSize
                    const leftOffset = widthPercent * event.col

                    const isHighlighted =
                      hoverGroup && hoverGroup === event._groupId

                    return (
                      <>
                        <EventBlock
                          key={event.id}
                          event={{
                            id: event.id,
                            title: event.title,
                            startTime: event.start_time,
                            endTime: event.end_time,
                            category: event.meta?.meeting_location || '',
                            color: event.appointment_color || event.color,
                            appointment_source: event.meta?.appointment_source,
                          }}
                          top={startPixels}
                          height={height}
                          fullWidth={false}
                          showTime={showTime}               // ⬅️ ADD THIS
                          style={{
                            position: 'absolute',
                            left: `${leftOffset}%`,
                            width: `${widthPercent}%`,
                            transition: 'all 0.2s',
                            boxShadow: isHighlighted
                              ? '0 0 0 1px #0003'
                              : undefined,
                            filter: isHighlighted ? 'brightness(1.12)' : undefined
                          }}
                          onMouseEnter={() => setHoverGroup(event._groupId)}
                          onMouseLeave={() => setHoverGroup(null)}
                          onClick={(id, e) => {
                            e.stopPropagation();
                            setSelectedEventId(id);
                            setOpenViewDialog(true);
                          }}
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
  )
}
