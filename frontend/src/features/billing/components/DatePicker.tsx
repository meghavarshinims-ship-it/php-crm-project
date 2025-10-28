import { useState, useEffect } from "react"
import { Controller, Control, FieldValues, Path } from "react-hook-form"
import { FormItem, FormControl } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { CalendarIcon } from "lucide-react"

interface FormDatePickerProps<T extends FieldValues> {
  name: Path<T>
  placeholder?: string
  control: Control<T>
}

const formatDate = (date?: Date) => {
  if (!date) return ""
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  const dd = String(date.getDate()).padStart(2, "0")
  const yyyy = date.getFullYear()
  return `${mm}/${dd}/${yyyy}`
}

export const FormDatePicker = <T extends FieldValues>({
  name,
  placeholder,
  control,
}: FormDatePickerProps<T>) => {
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState<Date | undefined>()

  return (
    <FormItem>
      <Controller
        name={name}
        control={control}
        render={({ field }) => {
          const selectedDate =
            field.value && typeof field.value === "object" && "getTime" in field.value
              ? (field.value as Date)
              : undefined

          useEffect(() => {
            if (selectedDate && !month) setMonth(selectedDate)
          }, [selectedDate, month])

          return (
            <FormControl>
              <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                  <div className="relative w-full">
                    <Input
                      value={formatDate(selectedDate)}
                      placeholder={placeholder}
                      readOnly
                      onClick={() => setOpen(true)}
                      className="cursor-pointer"
                    />
                    <CalendarIcon
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                      size={18}
                    />
                  </div>
                </PopoverTrigger>

                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    month={month}
                    onMonthChange={setMonth}
                    onSelect={(date) => {
                      if (!date) return
                      field.onChange(date)
                      setMonth(date)
                      setOpen(false)
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </FormControl>
          )
        }}
      />
    </FormItem>
  )
}
