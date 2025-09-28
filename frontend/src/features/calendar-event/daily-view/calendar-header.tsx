import { useEffect, useRef } from 'react'
import {
  eachDayOfInterval,
  endOfMonth,
  format,
  isEqual,
  startOfDay,
  startOfMonth,
} from 'date-fns'

interface CalendarHeaderProps {
  onSelectDay: (date: Date) => void
  selectedDay: Date
}

export default function CalendarHeader({
  onSelectDay,
  selectedDay,
}: CalendarHeaderProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const selectedDayRef = useRef<HTMLDivElement>(null)
  const monthStart = startOfMonth(selectedDay)
  const monthEnd = endOfMonth(selectedDay)

  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

  useEffect(() => {
    if (selectedDayRef.current && containerRef.current) {
      selectedDayRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      })
    }
  }, [selectedDay])

  return (
    <div className='w-full space-y-4'>
      <div className='w-full overflow-hidden overflow-x-auto pb-4'>
        <div
          className='flex h-[64px] min-w-max gap-2 bg-gray-700'
          ref={containerRef}
        >
          {days.map((day, index) => (
            <div
              key={index}
              ref={
                isEqual(startOfDay(day), startOfDay(selectedDay))
                  ? selectedDayRef
                  : null
              }
              className={`flex w-16 flex-col items-center justify-center ${
                isEqual(startOfDay(day), startOfDay(selectedDay))
                  ? 'bg-primary text-white'
                  : 'bg-gray-700 text-white'
              } hover:bg-primary cursor-pointer rounded-lg p-2 transition hover:text-white`}
              onClick={() => onSelectDay(day)}
            >
              <div>{format(day, 'EEE')}</div>
              <div>{format(day, 'd')}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
