'use client'

import { useEffect, useState } from 'react'
import { format, isValid } from 'date-fns'
import { BookAppointmentDialog } from '../calendar/manage-calendar/add-appointment-dialog'
import { CalendarDay } from './calendar-day'

interface CalendarGridProps {
  currentDate: Date
  viewType: 'daily' | 'monthly'
  events: Record<string, any[]>
}

export function CalendarGrid({
  currentDate,
  events: calendarEvents,
}: CalendarGridProps) {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false)
  const [event, setEvent] = useState<any>(null)
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  // Get first day of month and calculate grid
  const firstDay = new Date(year, month, 1)
  const startDate = new Date(firstDay)

  // Calculate days to go back to get to Sunday
  // getDay() returns 0 (Sun) to 6 (Sat)
  // We want to start from Sunday, so just go back by the day of week value
  const dayOfWeek = firstDay.getDay()
  startDate.setDate(startDate.getDate() - dayOfWeek)

  const days = []
  const currentGridDate = new Date(startDate)

  // Generate 6 weeks (42 days) for the calendar grid
  for (let i = 0; i < 42; i++) {
    const dayNumber = format(currentGridDate, 'yyyy-MM-dd')
    const isCurrentMonth = currentGridDate.getMonth() === month
    const events = isCurrentMonth
      ? calendarEvents[dayNumber.toString()] || []
      : []

    days.push({
      date: new Date(currentGridDate),
      dayNumber: currentGridDate.getDate(),
      isCurrentMonth,
      events,
    })

    currentGridDate.setDate(currentGridDate.getDate() + 1)
  }

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  useEffect(() => {
    console.log(calendarEvents)
  }, [calendarEvents])

  return (
    <div className='border-border overflow-hidden rounded-lg border bg-white'>
      {/* Header */}
      <div className='border-border grid grid-cols-7 border-b'>
        {weekDays.map((day) => (
          <div
            key={day}
            className='text-muted-foreground bg-muted/30 p-3 text-center text-sm font-medium'
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className='grid grid-cols-7'>
        {days.map((day, index) => (
          <CalendarDay
            key={index}
            date={day.date}
            dayNumber={day.dayNumber}
            isCurrentMonth={day.isCurrentMonth}
            events={day.events}
            isToday={day.date.toDateString() === new Date().toDateString()}
            onEditEvent={(event) => {
              setEvent(event)
              setAppointmentModalOpen(true)
            }}
          />
        ))}
      </div>

      <BookAppointmentDialog
        open={appointmentModalOpen}
        onOpenChange={setAppointmentModalOpen}
        data={{
          id: event?.meta?.id,
          calendar: event?.meta?.id,
          calendarId: event?.meta?.calendar?.id,
          contact: event?.meta?.contact?.id,
          description: event?.meta?.additional_info,
          slot: {
            start_time: isValid(new Date(event?.meta?.start_time))
              ? format(new Date(event?.meta?.start_time), 'hh-mm a')
              : '',
            end_time: isValid(new Date(event?.meta?.end_time))
              ? format(new Date(event?.meta?.end_time), 'hh-mm a')
              : '',
            calendar_timezone_time: {
              end: event?.meta?.end_time,
              start: event?.meta?.start_time,
            },
          },
          teamMember: event?.meta?.team_member?.id,
          timezone: event?.meta?.user_timezone,
          title: event?.meta?.appointment_title,
          timezoneSearch: event?.meta?.user_timezone,
          location: event?.meta?.meeting_location,
          meetingUrl: event?.meta?.meeting_url,
          date: isValid(new Date(event?.meta?.start_time))
            ? format(new Date(event?.meta?.start_time), 'yyyy-MM-dd')
            : '',
          person_address: event?.meta?.person_address || '',
          reminderTime: event?.meta?.reminder_before_minutes || 0,
        }}
      />
    </div>
  )
}
