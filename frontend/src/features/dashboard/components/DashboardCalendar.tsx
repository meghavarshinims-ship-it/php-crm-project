"use client"

import * as React from "react"
import { Calendar } from "@/components/ui/calendar"
import { useTranslation } from "react-i18next"

interface CustomCalendarProps {
  selected?: Date
  onSelect: (date?: Date) => void
  disabled?: (date: Date) => boolean
}

export function CustomCalendar({
  selected,
  onSelect,
  disabled,
}: CustomCalendarProps) {
  const { t } = useTranslation()
  const today = new Date()

  const [currentMonth, setCurrentMonth] = React.useState<Date>(
    selected ?? new Date(today.getFullYear(), today.getMonth(), 1)
  )

  const years = Array.from(
    { length: today.getFullYear() - 1900 + 1 },
    (_, i) => 1900 + i
  )

  const months = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december"
  ].map(month => t(`common.months.${month}`))

  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCurrentMonth(
      new Date(parseInt(e.target.value), currentMonth.getMonth(), 1)
    )
  }

  const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), parseInt(e.target.value), 1)
    )
  }

  return (
    <div className="p-2">
      {/* Month / Year dropdown */}
      <div className="flex gap-1 mb-2 justify-center w-[265px]">
        <select
          value={currentMonth.getFullYear()}
          onChange={handleYearChange}
          className="border px-2 py-1 rounded text-sm h-[28px]"
        >
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        <select
          value={currentMonth.getMonth()}
          onChange={handleMonthChange}
          className="border px-2 py-1 rounded text-sm h-[28px]"
        >
          {months.map((m, i) => (
            <option key={m} value={i}>{t(`full_month.${m.toLowerCase()}`)}</option>
          ))}
        </select>
      </div>

      <Calendar
        mode="single"
        selected={selected}
        onSelect={onSelect}
        month={currentMonth}
        onMonthChange={setCurrentMonth}
        disabled={disabled}
      />
    </div>
  )
}
