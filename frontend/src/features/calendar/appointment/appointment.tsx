import { useState } from 'react'
import { ChevronLeft, ChevronRight, Clock, Globe } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useAppointments } from './appointment-provider'

const timeSlots = [
  '08:00 AM',
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM',
  '07:00 PM',
  '08:00 PM',
  '09:00 PM',
]

const availableSlots = [
  '08:00 AM',
  '09:00 AM',
  '11:00 AM',
  '01:00 PM',
  '03:00 PM',
  '05:00 PM',
  '07:00 PM',
  '09:00 PM',
]
const highlightedSlot = '05:00 PM'

export default function CalendarBooking() {
  const { calendarAvailability } = useAppointments()

  const [selectedDate, setSelectedDate] = useState(23)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [currentMonth, setCurrentMonth] = useState(9) // October (0-indexed)
  const [currentYear, setCurrentYear] = useState(2025)

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (month: number, year: number) => {
    return new Date(year, month, 1).getDay()
  }

  const generateCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentMonth, currentYear)
    const firstDay = getFirstDayOfMonth(currentMonth, currentYear)
    const days = []

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(null)
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day)
    }

    return days
  }

  const navigateMonth = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (currentMonth === 0) {
        setCurrentMonth(11)
        setCurrentYear(currentYear - 1)
      } else {
        setCurrentMonth(currentMonth - 1)
      }
    } else {
      if (currentMonth === 11) {
        setCurrentMonth(0)
        setCurrentYear(currentYear + 1)
      } else {
        setCurrentMonth(currentMonth + 1)
      }
    }
  }

  return (
    <div className='flex min-h-screen bg-gray-50'>
      {/* Left Sidebar */}
      <div className='w-80 border-r border-gray-200 bg-white p-6'>
        <div className='mb-8'>
          <div className='mb-2 flex items-center gap-2'>
            <div className='flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600'>
              <div className='h-4 w-4 rounded-sm bg-white'></div>
            </div>
            <div>
              <div className='font-bold text-gray-900'>
                {calendarAvailability?.calendar?.name}
              </div>
              {/* <div className='text-xs text-gray-600'>IT SOLUTIONS</div> */}
            </div>
          </div>
          <div className='mb-4 text-sm text-gray-600'>General Calendar</div>
        </div>

        <div className='mb-6'>
          <h2 className='mb-2 text-lg font-semibold text-gray-900'>
            {calendarAvailability?.calendar?.calendar_type ?? ''}
          </h2>
          <div className='mb-2 flex items-center gap-2 text-sm text-gray-600'>
            <Clock className='h-4 w-4' />
            30 Mins
          </div>
          <div className='mb-4 text-sm text-gray-600'>Mon, Oct 11, 20245</div>
        </div>

        <div className='text-sm leading-relaxed text-gray-600'>
          <p className='mb-3'>
            Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris
            nisi ut aliquip ex ea commodo con
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className='flex flex-1'>
        {/* Calendar Section */}
        <div className='flex-1 p-8'>
          <div className='max-w-md'>
            <h3 className='mb-2 text-lg font-semibold text-gray-900'>
              Select Date & Time
            </h3>
            <p className='mb-6 text-sm text-gray-600'>
              Book your next appointment
            </p>

            {/* Calendar Header */}
            <div className='mb-6 flex items-center justify-between'>
              <h4 className='text-lg font-medium text-gray-900'>
                {monthNames[currentMonth]} {currentYear}
              </h4>
              <div className='flex gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => navigateMonth('prev')}
                  className='h-8 w-8 p-0'
                >
                  <ChevronLeft className='h-4 w-4' />
                </Button>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => navigateMonth('next')}
                  className='h-8 w-8 p-0'
                >
                  <ChevronRight className='h-4 w-4' />
                </Button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className='mb-6'>
              {/* Days of week header */}
              <div className='mb-2 grid grid-cols-7 gap-1'>
                {daysOfWeek.map((day) => (
                  <div
                    key={day}
                    className='py-2 text-center text-sm font-medium text-gray-500'
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar days */}
              <div className='grid grid-cols-7 gap-1'>
                {generateCalendarDays().map((day, index) => (
                  <button
                    key={index}
                    onClick={() => day && setSelectedDate(day)}
                    disabled={!day}
                    className={cn(
                      'h-10 rounded-md text-sm transition-colors',
                      !day && 'invisible',
                      day && 'hover:bg-gray-100',
                      day === selectedDate &&
                        'bg-gray-900 text-white hover:bg-gray-800',
                      day && day !== selectedDate && 'text-gray-700'
                    )}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* Timezone Selector */}
            <div className='mb-6 flex items-center gap-2 text-sm text-gray-600'>
              <Globe className='h-4 w-4' />
              <span>GMT+05:30 Asia/Calcutta (GMT+5:30)</span>
              <ChevronRight className='h-4 w-4' />
            </div>
          </div>
        </div>

        {/* Time Slots Section */}
        <div className='w-80 border-l border-gray-200 bg-white p-8'>
          <h3 className='mb-6 text-lg font-semibold text-gray-900'>
            Availability
          </h3>

          <div className='space-y-2'>
            {timeSlots.map((time) => {
              const isAvailable = availableSlots.includes(time)
              const isHighlighted = time === highlightedSlot

              return (
                <button
                  key={time}
                  onClick={() => isAvailable && setSelectedTime(time)}
                  disabled={!isAvailable}
                  className={cn(
                    'w-full rounded-md px-4 py-3 text-left text-sm transition-colors',
                    !isAvailable && 'cursor-not-allowed text-gray-400',
                    isAvailable &&
                      !isHighlighted &&
                      'border border-gray-200 text-gray-700 hover:bg-gray-50',
                    isHighlighted &&
                      'border border-orange-200 bg-orange-100 text-orange-700',
                    selectedTime === time && 'bg-gray-900 text-white'
                  )}
                >
                  {time}
                </button>
              )
            })}
          </div>

          {/* Action Buttons */}
          <div className='mt-8 flex gap-3'>
            <Button variant='outline' className='flex-1 bg-transparent'>
              Cancel
            </Button>
            <Button className='flex-1 bg-gray-900 hover:bg-gray-800'>
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
