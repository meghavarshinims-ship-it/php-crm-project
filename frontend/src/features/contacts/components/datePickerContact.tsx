
import * as React from "react"
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Input } from "@/components/ui/input"


interface DatePickerDOBProps {
  value: string | null 
  onChange: (value: string | null) => void 
  placeholder?: string 
  label?: string 
  error?: string 
}

export function DatePickerDOB({
  label,
  value,
  onChange,
  placeholder = "Select Date of Birth",
  error,
}: DatePickerDOBProps) {
  const [date, setDate] = React.useState<Date | undefined>(value ? new Date(value) : undefined)
  const [open, setOpen] = React.useState(false) // Control the popover visibility

  // Handle date selection from the calendar
  const handleSelect = (selected: Date | undefined) => {
    setDate(selected)
    if (selected) {
      // Store the date in 'YYYY-MM-DD' format for DB storage
      onChange(format(selected, "yyyy-MM-dd"))
    } else {
      onChange(null)
    }
    setOpen(false) // Close the popover after date is selected
  }

  // Format the date for display (MM/DD/YYYY format for UI)
  const formattedDate = date ? format(date, "MM/dd/yyyy") : placeholder

  return (
    <div className="w-full space-y-1">
      {/* Conditionally render the label if it exists */}
      {label && <label className="text-sm font-medium">{label}</label>}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
            <Input
            value={formattedDate}
            placeholder={placeholder}
            readOnly 
            onClick={() => setOpen(true)}
           className="w-full text-left"
          />

        </PopoverTrigger>

        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={handleSelect}
           // captionLayout="dropdown"
            fromYear={1900} // For Date of Birth range
            toYear={new Date().getFullYear()} // Current year for DOB range
            disabled={(d) => d > new Date()} // Disable future dates
          />
        </PopoverContent>
      </Popover>

      {/* Display the error message if it exists */}
      {error && <p className="text-red-500 text-xs">{error}</p>}
    </div>
  )
}
