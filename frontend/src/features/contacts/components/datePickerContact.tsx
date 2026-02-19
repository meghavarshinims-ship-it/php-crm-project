"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { CalendarIcon } from "@radix-ui/react-icons"
import { useTranslation } from "react-i18next"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface DatePickerDOBProps {
  value: Date | string | null
  onChange: (value: string | null) => void
  placeholder?: string
  label?: string
  error?: string
  usecase?: "page" | "modal"
}

export function DatePickerDOB({
  label,
  value,
  onChange,
  placeholder = "Select Date of Birth",
  error,
  usecase = "page", // default
}: DatePickerDOBProps) {
  const { t } = useTranslation()
  const today = new Date()
  const [date, setDate] = React.useState<Date | undefined>(value ? new Date(value) : undefined)
  const [open, setOpen] = React.useState(false)
  const [currentMonth, setCurrentMonth] = React.useState<Date>(
    value ? new Date(value) : new Date(today.getFullYear(), today.getMonth(), 1)
  )

  // Format date for display
  const formattedDate = date ? format(date, "MM/dd/yyyy") : placeholder

  const popoverZIndex = usecase === "modal" ? "z-[1001]" : "z-[9]"

  // Year and Month arrays
  const years = Array.from({ length: today.getFullYear() - 1900 + 1 }, (_, i) => 1900 + i)
  const months = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december"
  ].map(month => t(`common.months.${month}`))

  // When user selects a date
  const handleSelect = (selected: Date | undefined) => {
    setDate(selected)
    if (selected) {
      // Format and update the selected date in 'yyyy-MM-dd' format for DB
      onChange(format(selected, "yyyy-MM-dd"))
      setCurrentMonth(selected) // Update current month to selected date
    } else {
      onChange(null)
    }
    setOpen(false)
  }

  // When user changes year from dropdown
  // const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //   const newYear = parseInt(e.target.value)
  //   const newDate = new Date(newYear, currentMonth.getMonth(), 1)
  //   setCurrentMonth(newDate)
  // }

  // When user changes month from dropdown
  // const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //   const newMonth = parseInt(e.target.value)
  //   const newDate = new Date(currentMonth.getFullYear(), newMonth, 1)
  //   setCurrentMonth(newDate)
  // }

  // Handle month navigation from calendar arrows
  const handleMonthChangeFromCalendar = (newDate: Date) => {
    setCurrentMonth(newDate)
  }

  return (
    <div className="w-full space-y-1">
      {label && <label className="block text-sm font-semibold"><span>{label}</span></label>}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <div className="relative w-full">
            <Input
              value={formattedDate}
              placeholder={placeholder}
              readOnly
              onClick={() => setOpen(true)}
              className="w-full text-left placeholder:text-muted-foreground text-muted-foreground pr-10"
            />

            {/* Calendar Icon */}
            <CalendarIcon
              className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500 cursor-pointer"
              onClick={() => setOpen(true)}
            />
          </div>
        </PopoverTrigger>


        <PopoverContent className={`w-auto p-2 ${popoverZIndex}`} align="start">
          {/* Dropdowns for year and month */}
          <div className="flex justify-center items-center gap-1 mb-1 mt-1 w-[285px]" >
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
              <SelectTrigger className="h-[28px] text-sm min-h-[28px] max-h-[28px]">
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
              <SelectTrigger className="h-[28px] w-[130px] text-sm min-h-[28px] max-h-[28px]">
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

          {/* Calendar with month prop to control displayed month */}
          <Calendar
            mode="single"
            selected={date}
            onSelect={handleSelect}
            fromYear={1900}
            toYear={today.getFullYear()}
            disabled={(d) => d > today}
            month={currentMonth}
            onMonthChange={handleMonthChangeFromCalendar}
          />
        </PopoverContent>
      </Popover>

      {error && <p className="text-red-500 text-xs">{error}</p>}
    </div>
  )
}