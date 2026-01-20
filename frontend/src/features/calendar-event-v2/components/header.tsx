'use client'

import { ChevronLeft, ChevronRight, Menu, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

interface HeaderProps {
  view: 'day' | 'week' | 'month'
  setView: (view: 'day' | 'week' | 'month') => void
  currentDate: Date
  setCurrentDate: (date: Date) => void
  onMenuClick: () => void
  onAddSchedule: () => void
}

export default function Header({
  view,
  setView,
  currentDate,
  setCurrentDate,
  onMenuClick,
  onAddSchedule,
}: HeaderProps) {

  const { t } = useTranslation()
  const { i18n } = useTranslation();
  const [_miniDate, setMiniDate] = useState(new Date(currentDate))

  useEffect(() => {
    setMiniDate(new Date(currentDate))
  }, [currentDate])

  const handlePrevious = () => {
    const newDate = new Date(currentDate)
    if (view === 'day') newDate.setDate(newDate.getDate() - 1)
    else if (view === 'week') newDate.setDate(newDate.getDate() - 7)
    else newDate.setMonth(newDate.getMonth() - 1)
    setCurrentDate(newDate)
  }

  const handleNext = () => {
    const newDate = new Date(currentDate)
    if (view === 'day') newDate.setDate(newDate.getDate() + 1)
    else if (view === 'week') newDate.setDate(newDate.getDate() + 7)
    else newDate.setMonth(newDate.getMonth() + 1)
    setCurrentDate(newDate)
  }

  const handleToday = () => {
    setCurrentDate(new Date())
  }

  const getDisplayMonthLabel = () => {
    const monthLabel = Intl.DateTimeFormat(i18n.language, {
      month: "long",
      year: "numeric",
    }).format(currentDate);

    // Month view → ALWAYS show only the selected month
    if (view === "month") return monthLabel

    // Day view → Always single month
    if (view === "day") return monthLabel

    // Week view → detect if start and end months are different
    if (view === "week") {
      const start = new Date(currentDate)
      start.setDate(start.getDate() - start.getDay()) // beginning of week (Sun)

      const end = new Date(start)
      end.setDate(start.getDate() + 6) // end of week (Sat)

      const startLabel = start.toLocaleDateString("en-US", { month: "long" })
      const endLabel = end.toLocaleDateString("en-US", { month: "long" })
      const yearLabel = end.toLocaleDateString("en-US", { year: "numeric" })

      return startLabel === endLabel
        ? `${startLabel} ${yearLabel}`
        : `${startLabel} – ${endLabel} ${yearLabel}`
    }

    return monthLabel
  }


  return (
    <div className='border-border bg-card border-b p-2 md:p-4'>
      <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-0'>
        <div className='flex items-center gap-2 md:gap-4'>
          <Button
            variant='ghost'
            size='icon'
            onClick={onMenuClick}
          >
            <Menu className='h-4 w-4' />
          </Button>

          <div className='flex items-center gap-1 md:gap-2'>
            <Button
              variant='ghost'
              size='icon'
              onClick={handlePrevious}
              className='h-8 w-8 md:h-6 md:w-5'
            >
              <ChevronLeft className='h-4 w-4' />
            </Button>
            <Button
              variant='ghost'
              size='icon'
              onClick={handleNext}
              className='h-8 w-8 md:h-6 md:w-5'
            >
              <ChevronRight className='h-4 w-4' />
            </Button>

            <div className='text-foreground ml-2 text-sm font-semibold whitespace-nowrap md:ml-4 md:text-lg'>
              {getDisplayMonthLabel()}
            </div>
            <Button
              variant='ghost'
              size='sm'
              onClick={handleToday}
              className='border-1 ml-2 border-gray-300 text-gray-600 px-2 text-xs md:px-4 md:text-sm h-[36px]'
            >
              {t('common.today')}
            </Button>
          </div>
        </div>


        <div className='flex items-center gap-2 md:gap-3'>
          <div className="flex items-center">
            <Select
              value={view}
              onValueChange={(val) => setView(val as 'day' | 'week' | 'month')}
            >
              <SelectTrigger className="w-[130px] py-2 text-xs font-medium md:text-sm">
                <SelectValue placeholder="Select View" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem className='cursor-pointer' value="day">{t('common.day')}</SelectItem>
                <SelectItem className='cursor-pointer' value="week">{t('common.week')}</SelectItem>
                <SelectItem className='cursor-pointer' value="month">{t('common.month')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            className='bg-primary text-primary-foreground px-3 text-xs md:px-4 md:text-sm flex flex-row'
            onClick={onAddSchedule}
          >
            <span className='hidden sm:inline'>
              <Plus />
            </span>
            <span className='hidden sm:inline'>
              {t('calendar.add_schedule')}
            </span>
            <span className='sm:hidden text-lg'>
              <Plus />
            </span>
          </Button>
        </div>
      </div>
    </div>
  )
}
