'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

interface MiniCalendarProps {
  currentDate: Date
  setCurrentDate: (date: Date) => void
  onDateChange?: (ymd: string) => void
}

export default function MiniCalendar({
  currentDate,
  setCurrentDate,
  onDateChange
}: MiniCalendarProps) {
  const { t } = useTranslation()
  const { i18n } = useTranslation();
  const [miniDate, setMiniDate] = useState(new Date(currentDate))

  const getDaysInMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()

  const getFirstDayOfMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), 1).getDay()

  const handlePrevMonth = () =>
    setMiniDate(new Date(miniDate.getFullYear(), miniDate.getMonth() - 1))

  const handleNextMonth = () =>
    setMiniDate(new Date(miniDate.getFullYear(), miniDate.getMonth() + 1))

  const handleDateClick = (day: number) => {
    const newDate = new Date(miniDate.getFullYear(), miniDate.getMonth(), day)
    setCurrentDate(newDate)
    const y = newDate.getFullYear();
    const m = String(newDate.getMonth() + 1).padStart(2, "0");
    const d = String(newDate.getDate()).padStart(2, "0");
    onDateChange?.(`${y}-${m}-${d}`);
  }

  const monthYear = new Intl.DateTimeFormat(i18n.language, {
  month: "long",
  year: "numeric",
}).format(miniDate);
  const daysInMonth = getDaysInMonth(miniDate)
  const firstDay = getFirstDayOfMonth(miniDate)
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const emptyDays = Array.from({ length: firstDay }, (_, i) => i)

  // 🔥 Always 6 rows (42 cells)
  const totalCells = emptyDays.length + days.length
  const fillerCount = totalCells < 42 ? 42 - totalCells : 0
  const fillerDays = Array.from({ length: fillerCount }, (_, i) => i)

  // 🔹 Helpers for previous & next month base dates
  const prevMonthDate = new Date(miniDate.getFullYear(), miniDate.getMonth(), 0) // last day of previous month
  const nextMonthBase = new Date(miniDate.getFullYear(), miniDate.getMonth() + 1, 1) // first day of next month

  const isToday = (day: number) => {
    const today = new Date()
    return (
      day === today.getDate() &&
      miniDate.getMonth() === today.getMonth() &&
      miniDate.getFullYear() === today.getFullYear()
    )
  }

  const isSelected = (day: number) =>
    day === currentDate.getDate() &&
    miniDate.getMonth() === currentDate.getMonth() &&
    miniDate.getFullYear() === currentDate.getFullYear()

  useEffect(() => {
    setMiniDate(new Date(currentDate))
  }, [currentDate])


  return (
    <div className='bg-card rounded-lg'>
      <div className='mb-3 flex items-center justify-between'>
        <h3 className='text-foreground text-sm font-semibold'>{monthYear}</h3>
        <div className='flex gap-1'>
          <Button variant='ghost' size='icon' className='h-6 w-6' onClick={handlePrevMonth}>
            <ChevronLeft className='h-3 w-3' />
          </Button>
          <Button variant='ghost' size='icon' className='h-6 w-6' onClick={handleNextMonth}>
            <ChevronRight className='h-3 w-3' />
          </Button>
        </div>
      </div>

      <div className='mb-2 grid grid-cols-7 gap-1'>
        {[t('days.Sun'), t('days.Mon'), t('days.Tue'), t('days.Wed'), t('days.Thu'), t('days.Fri'), t('days.Sat')].map((day) => (
          <div key={day} className='text-muted-foreground h-6 text-center text-xs font-semibold'>
            {day}
          </div>
        ))}
      </div>

      <div className='grid grid-cols-7 gap-1'>
        {/* 🔹 Previous month days (replace empty blanks) */}
        {emptyDays.map((_, i) => {
          const dayNum =
            prevMonthDate.getDate() - emptyDays.length + 1 + i
          const newDate = new Date(
            prevMonthDate.getFullYear(),
            prevMonthDate.getMonth(),
            dayNum
          )
          const isTodayPrev =
            newDate.toDateString() === new Date().toDateString()

          return (
            <button
              key={`prev-${i}`}
              onClick={() => {
                setMiniDate(newDate)
                setCurrentDate(newDate)
                const ymd = newDate.toISOString().split('T')[0]
                onDateChange?.(ymd)
              }}
              className={`flex h-6 items-center justify-center rounded text-xs font-medium transition-colors
                ${isTodayPrev
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200'
                  : 'text-muted-foreground'}
                hover:bg-muted`}
            >
              {newDate.getDate()}
            </button>
          )
        })}

        {/* 🔹 Current month days */}
        {days.map((day) => (
          <button
            key={day}
            onClick={() => handleDateClick(day)}
            className={`flex h-6 items-center justify-center rounded text-xs font-medium transition-colors ${isSelected(day)
              ? 'bg-primary text-primary-foreground'
              : isToday(day)
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200'
                : 'hover:bg-muted text-foreground'
              }`}
          >
            {day}
          </button>
        ))}

        {/* 🔹 Next month filler days */}
        {fillerDays.map((_, i) => {
          const dayNum = i + 1
          const newDate = new Date(
            nextMonthBase.getFullYear(),
            nextMonthBase.getMonth(),
            dayNum
          )
          const isTodayNext =
            newDate.toDateString() === new Date().toDateString()

          return (
            <button
              key={`next-${i}`}
              onClick={() => {
                setMiniDate(newDate)
                setCurrentDate(newDate)
                const ymd = newDate.toISOString().split('T')[0]
                onDateChange?.(ymd)
              }}
              className={`flex h-6 items-center justify-center rounded text-xs font-medium transition-colors
                ${isTodayNext
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200'
                  : 'text-muted-foreground'}
                hover:bg-muted`}
            >
              {newDate.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}
