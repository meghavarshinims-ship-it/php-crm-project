"use client"

import { useState } from "react"
import { format } from "date-fns"
import { useController } from "react-hook-form"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { CalendarIcon } from "@radix-ui/react-icons"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { useTranslation } from "react-i18next"

interface DatePickerDOBFormProps {
    control: any
    name: string
    label?: string
    placeholder?: string
    usecase?: "page" | "modal"
}

export function DatePickerDOBForm({
    control,
    name,
    label,
    placeholder = "Select Date",
    usecase = "page", // default
}: DatePickerDOBFormProps) {

    const { t } = useTranslation()
    const today = new Date()

    const popoverZIndex = usecase === "modal" ? "z-[1001]" : "z-[9]"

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
        "january", "february", "march", "april", "may", "june",
        "july", "august", "september", "october", "november", "december"
    ].map(month => t(`common.months.${month}`))

    const handleSelect = (selected: Date | undefined) => {
        setDate(selected)

        if (selected) {
            onChange(format(selected, "yyyy-MM-dd")) // Save in DB format
            setCurrentMonth(selected)
        }

        setOpen(false)
    }

    // useEffect(() => {
    //     if (!open) return

    //     const close = () => setOpen(false)

    //     window.addEventListener("scroll", close, true)
    //     window.addEventListener("resize", close)

    //     return () => {
    //         window.removeEventListener("scroll", close, true)
    //         window.removeEventListener("resize", close)
    //     }
    // }, [open])

    return (
        <div className="w-full space-y-1">
            {label && <label className="block text-sm font-semibold">{label}</label>}

            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <div className="relative w-full">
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

                <PopoverContent className={`!w-[--radix-popover-trigger-width] p-1 ${popoverZIndex}`} align="start">
                    {/* Year & Month Dropdowns */}
                    <div className="flex justify-center items-center gap-1 mb-1 mt-1 w-full">
                        <Select
                            value={String(currentMonth.getFullYear())}
                            onValueChange={(value) =>
                                setCurrentMonth(
                                    new Date(parseInt(value), currentMonth.getMonth(), 1)
                                )
                            }
                        >
                            <SelectTrigger className="!h-[28px] w-[75px] text-[13px] px-2">
                                <SelectValue />
                            </SelectTrigger>

                            <SelectContent className="z-[1051] max-h-[360px]">
                                {years.map((y) => (
                                    <SelectItem key={y} value={String(y)} className="cursor-pointer">
                                        {y}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={String(currentMonth.getMonth())}
                            onValueChange={(value) =>
                                setCurrentMonth(
                                    new Date(currentMonth.getFullYear(), parseInt(value), 1)
                                )
                            }
                        >
                            <SelectTrigger className="!h-[28px] w-[110px] text-[13px] px-2">
                                <SelectValue />
                            </SelectTrigger>

                            <SelectContent className="z-[1051]">
                                {months.map((m, i) => (
                                    <SelectItem key={m} value={String(i)} className="cursor-pointer">
                                        {m}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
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
        </div >
    )
}
