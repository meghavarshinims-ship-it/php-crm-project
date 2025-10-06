'use client'

import { useState } from 'react'
import { CalendarHeader } from './calendar-header'
import { TimeGrid } from './time-grid'

export interface Event {
  id: string
  title: string
  startTime: string // Format: "HH:MM"
  endTime: string // Format: "HH:MM"
  color: string
}

export interface EventWithPosition extends Event {
  column: number
  totalColumns: number
}

interface DailyCalendarViewProps {
  events: Event[]
  currentDate?: Date
  setCurrentDate?: (date: Date) => void
}

function calculateEventPositions(events: Event[]): EventWithPosition[] {
  const timeToMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }

  // Sort events by start time
  const sortedEvents = [...events].sort((a, b) => {
    return timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
  })

  const eventsWithPosition: EventWithPosition[] = []
  const columns: { endTime: number; events: EventWithPosition[] }[] = []

  sortedEvents.forEach((event) => {
    const startMinutes = timeToMinutes(event.startTime)
    const endMinutes = timeToMinutes(event.endTime)

    // Find available column (one where all events have ended before this event starts)
    let columnIndex = columns.findIndex((col) => col.endTime <= startMinutes)

    if (columnIndex === -1) {
      // No available column, create a new one
      columnIndex = columns.length
      columns.push({ endTime: endMinutes, events: [] })
    } else {
      // Update the column's end time
      columns[columnIndex].endTime = Math.max(
        columns[columnIndex].endTime,
        endMinutes
      )
    }

    // Find all overlapping events to determine total columns needed
    const overlappingEvents = sortedEvents.filter((e) => {
      const eStart = timeToMinutes(e.startTime)
      const eEnd = timeToMinutes(e.endTime)
      return (
        (eStart < endMinutes && eEnd > startMinutes) || // e overlaps with event
        (startMinutes < eEnd && endMinutes > eStart) // event overlaps with e
      )
    })

    const eventWithPos: EventWithPosition = {
      ...event,
      column: columnIndex,
      totalColumns: Math.max(columns.length, overlappingEvents.length),
    }

    columns[columnIndex].events.push(eventWithPos)
    eventsWithPosition.push(eventWithPos)
  })

  // Update totalColumns for all events in overlapping groups
  eventsWithPosition.forEach((event) => {
    const startMinutes = timeToMinutes(event.startTime)
    const endMinutes = timeToMinutes(event.endTime)

    const maxColumns = Math.max(
      ...eventsWithPosition
        .filter((e) => {
          const eStart = timeToMinutes(e.startTime)
          const eEnd = timeToMinutes(e.endTime)
          return eStart < endMinutes && eEnd > startMinutes
        })
        .map((e) => e.column + 1)
    )

    event.totalColumns = maxColumns
  })

  return eventsWithPosition
}

export function DailyCalendarView({
  events,
  currentDate,
  setCurrentDate,
}: DailyCalendarViewProps) {
  const eventsWithPosition = calculateEventPositions(events)

  const handlePreviousDay = () => {
    const newDate = currentDate ? new Date(currentDate) : new Date()
    newDate.setDate(newDate.getDate() - 1)
    setCurrentDate?.(newDate)
  }

  const handleNextDay = () => {
    const newDate = currentDate ? new Date(currentDate) : new Date()
    newDate.setDate(newDate.getDate() + 1)
    setCurrentDate?.(newDate)
  }

  const handleToday = () => {
    setCurrentDate?.(new Date())
  }

  return (
    <div className='flex h-screen flex-col'>
      <CalendarHeader
        currentDate={currentDate as Date}
        onPreviousDay={handlePreviousDay}
        onNextDay={handleNextDay}
        onToday={handleToday}
      />
      <div className='flex-1 overflow-auto pt-5'>
        <TimeGrid events={eventsWithPosition} />
      </div>
    </div>
  )
}
