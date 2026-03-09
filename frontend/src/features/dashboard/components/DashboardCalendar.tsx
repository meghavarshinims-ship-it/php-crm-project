"use client"

import * as React from "react"
import { Calendar } from "@/components/ui/calendar"
import { useTranslation } from "react-i18next"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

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

  // const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //   setCurrentMonth(
  //     new Date(parseInt(e.target.value), currentMonth.getMonth(), 1)
  //   )
  // }

  // const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //   setCurrentMonth(
  //     new Date(currentMonth.getFullYear(), parseInt(e.target.value), 1)
  //   )
  // }

  return (
    <div className="p-2">
      {/* Month / Year dropdown */}
      <div className="flex gap-1 mb-2 justify-center w-[285px]">
        {/* <select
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
            <option key={m} value={i}>{m}</option>
          ))}
        </select> */}
        {/* Year Select */}
        <Select
          value={currentMonth.getFullYear().toString()}
          onValueChange={(value) => {
            const newYear = parseInt(value)
            setCurrentMonth(
              new Date(newYear, currentMonth.getMonth(), 1)
            )
          }}
        >
          <SelectTrigger className="h-[28px] text-sm min-h-[28px] max-h-[28px] [&>svg]:!text-black [&>svg]:opacity-100">
            <SelectValue />
          </SelectTrigger>

          {/* No max-height / no scroll buttons */}
          <SelectContent
            className="z-[1051] max-h-[360px]"
          >
            {years.map((year) => (
              <SelectItem key={year} value={year.toString()}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Month Select */}
        <Select
          value={currentMonth.getMonth().toString()}
          onValueChange={(value) => {
            const newMonth = parseInt(value)
            setCurrentMonth(
              new Date(currentMonth.getFullYear(), newMonth, 1)
            )
          }}
        >
          <SelectTrigger className="h-[28px] w-[130px] text-sm min-h-[28px] max-h-[28px] [&>svg]:!text-black [&>svg]:opacity-100">
            <SelectValue />
          </SelectTrigger>

          <SelectContent className="z-[1051]">
            {months.map((month, index) => (
              <SelectItem key={month} value={index.toString()}>
                {month}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
