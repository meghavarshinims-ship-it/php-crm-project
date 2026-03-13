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
import AddScheduleModal from './AddScheduleModal'
import { useTranslation } from 'react-i18next'
import MeetingIcon from './MeetingIcon'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface MonthViewProps {
  date: Date
}

export default function MonthView({ date }: MonthViewProps) {
  const { t } = useTranslation()
  const { tasks = [], isLoading } = useCalendarContext()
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
  const [openAddDialog, setOpenAddDialog] = useState(false)
  const [selectedDateForAdd, setSelectedDateForAdd] = useState<Date | null>(null)

  const getEventsForDay = (day: Date) => {
    return tasks.filter((event) => isSameDay(event.date, day))
  }

  const parseTime = (timeStr: string) => {
    const time = parse(timeStr, 'HH:mm', new Date())
    return format(time, 'h:mm a')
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
    <div className="h-full overflow-auto max-h-[calc(100vh-150px)] p-3 rounded-0">
      <div className="bg-card border-border overflow-hidden rounded-lg border shadow-sm">
        {/* Header Row */}
        <div className="bg-card border-border grid grid-cols-7 border-b">
          {[t('days.Sun'), t('days.Mon'), t('days.Tue'), t('days.Wed'), t('days.Thu'), t('days.Fri'), t('days.Sat')].map((day) => (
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

                const visibleEvents = dayEvents.slice(0, 3)
                const remainingCount = dayEvents.length - visibleEvents.length

                // ✅ Smart popover direction logic
                const isBottomHalf =
                  weekIdx >= Math.floor(weeks.length / 2)
                const popoverSide = isBottomHalf ? 'top' : 'bottom'

                return (
                  <div
                    key={dayIdx} onClick={() => {
                      const now = new Date();
                      const roundedDate = new Date(day);
                      roundedDate.setHours(now.getHours(), now.getMinutes(), 0, 0);
                      if (roundedDate.getMinutes() < 30) roundedDate.setMinutes(30);
                      else {
                        roundedDate.setMinutes(0);
                        roundedDate.setHours(roundedDate.getHours() + 1);
                      }
                      setSelectedDateForAdd(roundedDate)
                      setOpenAddDialog(true)
                    }}
                    className={`relative p-1 md:p-2 min-h-[175px] max-h-[175px] overflow-y-auto ${isCurrentMonth ? 'bg-card' : 'bg-muted'}
      ${isToday ? 'bg-blue-50 dark:bg-blue-950' : ''}`}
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
                        //const colors = getEventColors(event.appointment_color || "#4DB251")
                        const colors = getEventColors("#4DB251")

                        const meetingType =
                          event.meta.meeting_location === "Online" ? "online" : "in-person"

                        return (
                          <div
                            key={event.id}
                            className="flex items-center cursor-pointer truncate rounded-md px-1 py-0.5 text-xs md:px-2 md:py-1 transition-all hover:scale-[1.02] hover:shadow-md"
                            style={{
                              // background: colors.bg,
                              // border: `1px solid ${colors.border}`,
                              // color: colors.text,
                              background: event.meta?.appointment_source === 'Task Creation' ? '#fae7cd' : colors.bg,
                              border: event.meta?.appointment_source === 'Task Creation' ? `1px solid #e3e1e1` : `1px solid ${colors.border}`,
                              color: event.meta?.appointment_source === 'Task Creation' ? '#6b6a6a' : colors.text,
                            }}
                            onClick={(e) => {
                              e.stopPropagation() // ✅ THIS IS THE FIX
                              setSelectedEventId(event.id)
                              setOpenViewDialog(true)
                            }}
                          >
                            {/* 🎯 Icon follows appointment_color */}
                            <MeetingIcon
                              type={meetingType}
                              //color={event.appointment_color ?? "#4DB251"}
                              color={event.meta?.appointment_source === 'Task Creation' ? '#6b6a6a' : '#4DB251'}
                              source={event.meta?.appointment_source}
                            />

                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="flex-1 truncate font-semibold">
                                    {event.title}
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {event.title}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>

                            <div className="font-medium ml-1">
                              {parseTime(event.start_time)}
                            </div>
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
                            <button onClick={(e) => {
                              e.stopPropagation();
                            }} className="text-muted-foreground px-1 text-xs md:px-2 hover:text-blue-600">
                              +{remainingCount} {t('common.more')}
                            </button>
                          </PopoverTrigger>
                          <PopoverContent onClick={(e) => {
                            e.stopPropagation();
                          }}
                            side={popoverSide}
                            align="center"
                            className="w-60 bg-white shadow-md border rounded-lg p-[10px] pb-1 z-[9]"
                          >
                            <div className="mb-2 text-sm font-semibold">
                              {format(day, 'EEEE, MMM d')}
                            </div>
                            <div className="space-y-1 max-h-60 overflow-auto">
                              {dayEvents.map((event) => {
                                const colors = getEventColors(event.appointment_color || "#4DB251")
                                return (
                                  <div
                                    key={event.id}
                                    className="flex cursor-pointer mb-[6px] items-center justify-between truncate rounded-[8px] px-2 py-1 text-xs transition hover:bg-gray-100"
                                    style={{
                                      // background: colors.bg,
                                      // color: colors.text,
                                      // border: `1px solid ${colors.border}`
                                      background: event.meta?.appointment_source === 'Task Creation' ? '#fae7cd' : colors.bg,
                                      color: event.meta?.appointment_source === 'Task Creation' ? '#6b6a6a' : colors.text,
                                      border: event.meta?.appointment_source === 'Task Creation' ? `1px solid #e3e1e1` : `1px solid ${colors.border}`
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
                                    <div className="font-semibold">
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
