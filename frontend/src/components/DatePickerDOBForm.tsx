"use client"

import { useState } from "react"
import { format } from "date-fns"
import { useController } from "react-hook-form"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { CalendarIcon } from "@radix-ui/react-icons"

interface DatePickerDOBFormProps {
    control: any
    name: string
    label?: string
    placeholder?: string
}

export function DatePickerDOBForm({
    control,
    name,
    label,
    placeholder = "Select Date",
}: DatePickerDOBFormProps) {

    const today = new Date()

    const {
        field: { value, onChange }
    } = useController({ name, control })

    const initialDate = value ? new Date(value) : undefined

    const [open, setOpen] = useState(false)
    const [date, setDate] = useState<Date | undefined>(initialDate)
    const [currentMonth, setCurrentMonth] = useState<Date>(
        initialDate
            ? new Date(initialDate)
            : new Date(today.getFullYear(), today.getMonth(), 1)
    )

    const formattedDate = date ? format(date, "MM/dd/yyyy") : placeholder

    const years = Array.from({ length: today.getFullYear() - 1900 + 1 }, (_, i) => 1900 + i)
    const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ]

    const handleSelect = (selected: Date | undefined) => {
        setDate(selected)

        if (selected) {
            onChange(format(selected, "yyyy-MM-dd")) // Save in DB format
            setCurrentMonth(selected)
        }

        setOpen(false)
    }

    return (
        <div className="w-full space-y-1">
            {label && <label className="block mb-2 text-sm font-semibold">{label}</label>}

            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <div className="relative">
                        <Input
                            value={formattedDate}
                            readOnly
                            placeholder={placeholder}
                            onClick={() => setOpen(true)}
                            className="cursor-pointer pr-10 text-sm text-gray-600"
                        />
                        <CalendarIcon
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 cursor-pointer"
                            onClick={() => setOpen(true)}
                        />
                    </div>
                </PopoverTrigger>

                <PopoverContent className="w-auto p-2" align="start">
                    {/* Year & Month Dropdowns */}
                    <div className="flex justify-center items-center gap-1 mb-1 mt-1 w-[265px]">
                        <select
                            value={currentMonth.getFullYear()}
                            onChange={(e) =>
                                setCurrentMonth(
                                    new Date(parseInt(e.target.value), currentMonth.getMonth(), 1)
                                )
                            }
                            className="border border-gray-300 px-2 py-1 rounded-md text-sm h-[28px]"
                        >
                            {years.map((y) => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>

                        <select
                            value={currentMonth.getMonth()}
                            onChange={(e) =>
                                setCurrentMonth(
                                    new Date(currentMonth.getFullYear(), parseInt(e.target.value), 1)
                                )
                            }
                            className="border border-gray-300 px-2 py-1 rounded-md text-sm h-[28px]"
                        >
                            {months.map((m, i) => (
                                <option key={m} value={i}>{m}</option>
                            ))}
                        </select>
                    </div>

                    {/* Calendar */}
                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={handleSelect}
                        month={currentMonth}
                        onMonthChange={setCurrentMonth}
                        fixedWeeks
                    />

                </PopoverContent>
            </Popover>
        </div>
    )
}
