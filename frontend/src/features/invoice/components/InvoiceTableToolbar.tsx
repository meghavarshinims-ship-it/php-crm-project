import React, { useState } from "react"
import { Search, Mail, Calendar as CalendarIcon } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import type { DateRange } from "react-day-picker"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"


interface Props {
  onSearch?: (query: string) => void
  onFilterChange?: (filters: {
    dateRange?: DateRange
    client?: string
    status?: string
  }) => void
  onSendReminder?: () => void
}

const DateRangePicker: React.FC<{
  value?: DateRange
  onChange?: (range: DateRange | undefined) => void
  placeholder?: string
}> = ({ value, onChange, placeholder }) => {
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState<Date | undefined>(value?.from)

  const handleSelect = (range: DateRange | undefined) => {
    onChange?.(range)
    if (range?.from && range?.to) setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="relative w-full">
          <Input
            readOnly
            value={
              value?.from
                ? value.to
                  ? `${value.from.toLocaleDateString()} - ${value.to.toLocaleDateString()}`
                  : value.from.toLocaleDateString()
                : ""
            }
            placeholder={placeholder}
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
          mode="range"
          selected={value}
          month={month}
          onMonthChange={setMonth}
          onSelect={handleSelect}
          numberOfMonths={2}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  )
}

const InvoiceTableToolbar: React.FC<Props> = ({
  onSearch,
  onFilterChange,
  onSendReminder,
}) => {
  const [searchQuery, setSearchQuery] = useState("")
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined)
  const [selectedClient, setSelectedClient] = useState("")
  const [selectedStatus, setSelectedStatus] = useState("")

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchQuery(value)
    onSearch?.(value)
  }

  const handleFilterChange = (type: string, value: any) => {
    const newFilters = {
      dateRange,
      client: selectedClient,
      status: selectedStatus,
      [type]: value,
    }
    if (type === "dateRange") setDateRange(value)
    if (type === "client") setSelectedClient(value)
    if (type === "status") setSelectedStatus(value)
    onFilterChange?.(newFilters)
  }

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between bg-white p-4 border-b">
      <div className="relative w-full md:w-[250px]">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
        <Input
          type="text"
          placeholder="Search invoice..."
          value={searchQuery}
          onChange={handleSearchChange}
          className="pl-8"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-[240px]">
          <DateRangePicker
            value={dateRange}
            onChange={(range) => handleFilterChange("dateRange", range)}
            placeholder="Filter by Date Range"
          />
        </div>

        <Select
          onValueChange={(value) => handleFilterChange("client", value)}
          value={selectedClient}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by Client" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Clients</SelectItem>
            <SelectItem value="TechNova Solutions">TechNova Solutions</SelectItem>
            <SelectItem value="BuildSmart Contractors">BuildSmart Contractors</SelectItem>
            <SelectItem value="GreenWorld Energy">GreenWorld Energy</SelectItem>
          </SelectContent>
        </Select>

        <Select
          onValueChange={(value) => handleFilterChange("status", value)}
          value={selectedStatus}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Filter by Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
          </SelectContent>
        </Select>

       <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onSendReminder}
                className="flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg"
                variant="default"
              >
                <Mail className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" align="center">
              <p>Send Reminder</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  )
}

export default InvoiceTableToolbar
