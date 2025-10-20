'use client'

import { useState } from 'react'
import { format, isValid } from 'date-fns'
import { BookAppointmentDialog } from '@/features/calendar/manage-calendar/add-appointment-dialog'
import { DeleteConfirmDialog } from '@/features/media-storage/components/delete-confirm-dialog'
import { useDeleteAppointment } from '../hooks/useDeleteAppointment'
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
    console.log(event, '@nnn')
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

    console.log(eventWithPos, '@eventWithPos')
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
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<any>(null)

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

  const { mutateAsync, isPending: isLoadingDelete } = useDeleteAppointment()

  const handleDelete = async () => {
    if (!selectedEvent) return
    await mutateAsync(selectedEvent?.meta?.id)
    setDeleteConfirmOpen(false)
    setSelectedEvent(null)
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
        <TimeGrid
          events={eventsWithPosition}
          onEditEvent={(event) => {
            setSelectedEvent(event)
            setAppointmentModalOpen(true)
          }}
          onDeleteEvent={(event) => {
            setSelectedEvent(event)
            setDeleteConfirmOpen(true)
          }}
        />
      </div>

      <BookAppointmentDialog
        open={appointmentModalOpen}
        onOpenChange={setAppointmentModalOpen}
        data={{
          id: selectedEvent?.meta?.id,
          calendar: selectedEvent?.meta?.id,
          calendarId: selectedEvent?.meta?.calendar?.id,
          contact: selectedEvent?.meta?.contact?.id,
          description: selectedEvent?.meta?.additional_info,
          slot: {
            start_time: isValid(new Date(selectedEvent?.meta?.start_time))
              ? format(new Date(selectedEvent?.meta?.start_time), 'hh-mm a')
              : '',
            end_time: isValid(new Date(selectedEvent?.meta?.end_time))
              ? format(new Date(selectedEvent?.meta?.end_time), 'hh-mm a')
              : '',
            calendar_timezone_time: {
              end: selectedEvent?.meta?.end_time,
              start: selectedEvent?.meta?.start_time,
            },
          },
          teamMember: selectedEvent?.meta?.team_member?.id,
          timezone: selectedEvent?.meta?.calendar?.timezone_details?.name,
          title: selectedEvent?.meta?.appointment_title,
          timezoneSearch: selectedEvent?.meta?.calendar?.timezone_details?.name,
          location: selectedEvent?.meta?.meeting_location,
          meetingUrl: selectedEvent?.meta?.meeting_url,
          date: isValid(new Date(selectedEvent?.meta?.start_time))
            ? format(new Date(selectedEvent?.meta?.start_time), 'yyyy-MM-dd')
            : '',
          person_address: selectedEvent?.meta?.person_address,
          reminderTime: selectedEvent?.meta?.reminder_before_minutes,
        }}
      />

      <DeleteConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        onConfirm={handleDelete}
        isLoading={isLoadingDelete}
        title='Delete Appointment'
      />
    </div>
  )
}
