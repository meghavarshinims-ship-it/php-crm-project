import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Check } from "lucide-react"
import { FaChevronDown } from "react-icons/fa"
import clearSVG from "@/assets/clearFilter.svg"

export interface Option {
    label: string
    value: string
}

export interface SingleSelectDropdownProps {
    options: Option[]
    placeholder?: string
    label?: string
    value?: Option | null
    onChange?: (value: Option | null) => void
    clearTrigger?: boolean
    onClear?: () => void
}

export function SingleSelectDropdown({
    options,
    placeholder = "Select",
    label,
    value = null,
    onChange,
    clearTrigger,
    onClear,
}: SingleSelectDropdownProps) {
    const [selected, setSelected] = useState<Option | null>(value)

    // reset on clearTrigger change
    useEffect(() => {
        if (clearTrigger) {
            setSelected(null)
            onChange?.(null)
            onClear?.()
        }
    }, [clearTrigger])

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className="h-10 w-[155px] flex justify-between font-normal border-[1.5px] border-gray-300"
                    style={{ borderRadius: "5px" }}
                >
                    <span className="truncate">{selected ? selected.label : placeholder}</span>

                    {/* dropdown chevron */}
                    <div className="flex items-center gap-2">
                        <FaChevronDown className="h-3 w-3 opacity-60" />

                        {/* clear button (only show when selected) */}
                        {selected && (
                            <img
                                src={clearSVG}
                                alt="Clear"
                                className="w-4 h-4 cursor-pointer"
                                onClick={(e) => {
                                    e.stopPropagation() // prevent opening popover
                                    setSelected(null)
                                    onChange?.(null)
                                }}
                            />
                        )}
                    </div>
                </Button>
            </PopoverTrigger>

            <PopoverContent className="p-3 space-y-2 w-[200px]">
                {label && <h4 className="text-sm font-medium">{label}</h4>}
                <div className="overflow-y-auto space-y-1 max-h-48">
                    {options.map((opt) => (
                        <div
                            key={opt.value}
                            className="flex items-center justify-between p-1 text-sm hover:bg-muted/30 rounded cursor-pointer"
                            onClick={() => {
                                setSelected(opt)
                                onChange?.(opt)
                            }}
                        >
                            {opt.label}
                            {selected?.value === opt.value && <Check className="w-4 h-4 text-primary" />}
                        </div>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    )
}
