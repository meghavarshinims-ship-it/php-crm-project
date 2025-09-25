import { useRef, useEffect } from "react"
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
} from "@/components/ui/form"
import { Checkbox } from "@/components/ui/checkbox"
import { ChevronDown } from "lucide-react"
import { CustomFormMessage } from "./FormMessage"
import type { FieldError, UseFormReturn } from "react-hook-form"
import type { Contact } from "@/types/contact"
import { cn } from "@/lib/utils"

interface SelectOption {
  label: string
  value: string
}

interface MultiSelectFieldProps {
  name: keyof Contact
  label: string
  placeholder: string
  options: SelectOption[]
  form: UseFormReturn<Contact>
  openDropdown: keyof Contact | null
  setOpenDropdown: (name: keyof Contact | null) => void
}

export const MultiSelectField = ({
  name,
  label,
  placeholder,
  options,
  form,
  openDropdown,
  setOpenDropdown,
}: MultiSelectFieldProps) => {
  const isOpen = openDropdown === name
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpenDropdown(null)
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    } else {
      document.removeEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen, setOpenDropdown])

  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState: { error } }) => {
        const selectedValues: string[] = Array.isArray(field.value)
          ? field.value
          : []

        const toggleOption = (value: string) => {
          const updatedValues = selectedValues.includes(value)
            ? selectedValues.filter((v) => v !== value)
            : [...selectedValues, value]
          field.onChange(updatedValues)
        }

        const handleButtonClick = (e: React.MouseEvent) => {
          e.preventDefault()
          e.stopPropagation()
          setOpenDropdown(isOpen ? null : name)
        }

        const getDisplayText = () => {
          if (selectedValues.length === 0) return placeholder
          if (selectedValues.length === 1)
            return (
              options.find((opt) => opt.value === selectedValues[0])?.label ||
              ""
            )
          return `${selectedValues.length} selected`
        }

        return (
          <FormItem className="relative">
            <FormLabel className="text-foreground font-semibold">
              {label.replace("*", "")}
              {/* {label.includes('*') && <span className="text-destructive ml-1">*</span>} */}
            </FormLabel>

            <FormControl>
              <div className="relative">
                <button
                  type="button"
                  onClick={handleButtonClick}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm border rounded-md bg-background text-left ${
                    error ? "border-destructive focus:border-destructive" : "border-input"
                  }`}
                >
                  <span
                    className={
                      selectedValues.length === 0
                        ? "text-muted-foreground text-sm"
                        : ""
                    }
                  >
                    <span className="text-sm">{getDisplayText()}</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 transition-transform",
                      isOpen ? "rotate-180 text-muted-foreground" : "text-muted-foreground"
                    )}
                  />
                </button>

                {isOpen && (
                  <div
                    ref={dropdownRef}
                    className="absolute z-10 mt-1 w-full bg-background border rounded-md shadow-lg max-h-60 overflow-y-auto"
                  >
                    {options.length === 0 ? (
                      <div className="px-4 py-2 text-muted-foreground text-sm">
                        No data found
                      </div>
                    ) : (
                      options.map((option) => (
                        <div
                          key={option.value}
                          className="flex items-center px-3 py-2 hover:bg-accent cursor-pointer"
                        >
                          <Checkbox
                            checked={selectedValues.includes(option.value)}
                            className="mr-2 text-sm data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                            onCheckedChange={() => toggleOption(option.value)}
                          />
                          <span className="text-sm">{option.label}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </FormControl>

            <CustomFormMessage error={error as FieldError} />
          </FormItem>
        )
      }}
    />
  )
}
