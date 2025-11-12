'use client'

import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  parse,
} from 'date-fns'
import { useCalendarContext } from '../context/calendar-context'
import { getEventColors } from '../helper'
import { useState } from 'react'
import ViewScheduleModal from './ViewScheduleModal'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

interface MonthViewProps {
  date: Date
}

export default function MonthView({ date }: MonthViewProps) {
  const { tasks = [] } = useCalendarContext()
  const monthStart = startOfMonth(date)
  const monthEnd = endOfMonth(date)
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 })
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 })

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd })
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) =>
    days.slice(i * 7, (i + 1) * 7)
  )

  const [openViewDialog, setOpenViewDialog] = useState(false)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [openPopover, setOpenPopover] = useState<string | null>(null)

  const getEventsForDay = (day: Date) => {
    return tasks.filter((event) => isSameDay(event.date, day))
  }

  const parseTime = (timeStr: string) => {
    const time = parse(timeStr, 'HH:mm', new Date())
    return format(time, 'h:mm a')
  }

  return (
    <div className="bg-background h-full overflow-auto p-2 md:p-4">
      <div className="bg-card border-border overflow-hidden rounded-lg border shadow-sm">
        {/* Header Row */}
        <div className="bg-card border-border grid grid-cols-7 border-b">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div
              key={day}
              className="text-foreground border-border border-r p-2 text-center text-xs font-semibold last:border-r-0 md:p-4 md:text-base"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Month Grid */}
        <div className="divide-border divide-y">
          {weeks.map((week, weekIdx) => (
            <div
              key={weekIdx}
              className="divide-border grid grid-cols-7 divide-x"
            >
              {week.map((day, dayIdx) => {
                const dayEvents = getEventsForDay(day)
                const isCurrentMonth = isSameMonth(day, date)
                const isToday = isSameDay(day, new Date())

                const visibleEvents = dayEvents.slice(0, 4)
                const remainingCount = dayEvents.length - visibleEvents.length

                // ✅ Smart popover direction logic
                const isBottomHalf =
                  weekIdx >= Math.floor(weeks.length / 2)
                const popoverSide = isBottomHalf ? 'top' : 'bottom'

                return (
                  <div
                    key={dayIdx}
                    className={`relative min-h-20 p-1 md:min-h-32 md:p-2 ${isCurrentMonth ? 'bg-card' : 'bg-muted'
                      } ${isToday ? 'bg-blue-50 dark:bg-blue-950' : ''}`}
                  >
                    {/* Date */}
                    <div
                      className={`mb-1 text-xs font-semibold md:text-sm ${isToday
                          ? 'bg-primary text-primary-foreground flex h-5 w-5 items-center justify-center rounded-full text-xs md:h-6 md:w-6'
                          : isCurrentMonth
                            ? 'text-foreground'
                            : 'text-muted-foreground'
                        }`}
                    >
                      {format(day, 'd')}
                    </div>

                    {/* Events */}
                    <div className="space-y-0.5 md:space-y-1">
                      {visibleEvents.map((event) => {
                        const colors = getEventColors(event.color)
                        return (
                          <div
                            key={event.id}
                            className="flex cursor-pointer truncate rounded px-1 py-0.5 text-xs md:px-2 md:py-1 transition hover:brightness-95"
                            style={{
                              background: colors.bg,
                              border: colors.border,
                              color: colors.text,
                            }}
                            onClick={() => {
                              setSelectedEventId(event.id)
                              setOpenViewDialog(true)
                            }}
                          >
                            <div className="flex-1 truncate">
                              {event.title}
                            </div>
                            <div>{parseTime(event.start_time)}</div>
                          </div>
                        )
                      })}

                      {/* More events link */}
                      {remainingCount > 0 && (
                        <Popover
                          open={openPopover === format(day, 'yyyy-MM-dd')}
                          onOpenChange={(isOpen) =>
                            setOpenPopover(
                              isOpen ? format(day, 'yyyy-MM-dd') : null
                            )
                          }
                        >
                          <PopoverTrigger asChild>
                            <button className="text-muted-foreground px-1 text-xs md:px-2 hover:text-blue-600">
                              +{remainingCount} more
                            </button>
                          </PopoverTrigger>
                          <PopoverContent
                            side={popoverSide}
                            align="center"
                            className="w-64 bg-white shadow-md border rounded-md p-2"
                          >
                            <div className="mb-1 text-xs font-semibold text-gray-600">
                              {format(day, 'EEEE, MMM d')}
                            </div>
                            <div className="space-y-1 max-h-60 overflow-auto">
                              {dayEvents.map((event) => {
                                const colors = getEventColors(event.color)
                                return (
                                  <div
                                    key={event.id}
                                    className="flex cursor-pointer items-center justify-between truncate rounded px-2 py-1 text-xs transition hover:bg-gray-100"
                                    style={{
                                      color: colors.text,
                                    }}
                                    onClick={() => {
                                      setSelectedEventId(event.id)
                                      setOpenViewDialog(true)
                                      setOpenPopover(null)
                                    }}
                                  >
                                    <div className="truncate font-medium">
                                      {event.title}
                                    </div>
                                    <div className="text-[11px] text-gray-500">
                                      {parseTime(event.start_time)}
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </PopoverContent>
                        </Popover>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Global View Schedule Modal */}
      <ViewScheduleModal
        open={openViewDialog}
        onClose={() => setOpenViewDialog(false)}
        appointmentId={selectedEventId}
      />
    </div>
  )
}
