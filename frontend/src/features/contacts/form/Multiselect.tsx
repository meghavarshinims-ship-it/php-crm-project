import { useRef, useEffect } from "react"
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
} from "@/components/ui/form"
import { Checkbox } from "@/components/ui/checkbox"
import { ChevronDown, PlusCircle } from "lucide-react"
import { CustomFormMessage } from "./FormMessage"
import type { FieldError, UseFormReturn, Path, FieldValues } from "react-hook-form"
import { cn } from "@/lib/utils"
import { Label } from "@radix-ui/react-label"
import { useTranslation } from "react-i18next"
// import TagsDialog from "../components/ContactTable/dialogs/TagsDialog"

interface SelectOption {
  label: string
  value: string
}

interface MultiSelectFieldProps<T extends FieldValues> {
  name: Path<T>
  label: string
  placeholder: string
  options: SelectOption[]
  form: UseFormReturn<T>
  openDropdown: string | null
  setOpenDropdown: (name: Path<T> | null) => void
  addNewTag?: boolean
  setOpenDialog?: any
}

export const MultiSelectField = <T extends FieldValues>({
  name,
  label,
  placeholder,
  options,
  form,
  openDropdown,
  setOpenDropdown,
  setOpenDialog,
}: MultiSelectFieldProps<T>) => {
  const isOpen = openDropdown === (name as string)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { t } = useTranslation();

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
          return `${selectedValues.length} ${t("common.selected")}`
        }

        return (
          <FormItem className="relative">
            <FormLabel className="text-foreground font-semibold flex items-center justify-between ">
              {label.replace("*", "")}
              {/* {label.includes('*') && <span className="text-destructive ml-1">*</span>} */}
              {["tag", "tags"].includes(name as string) && <PlusCircle className='text-[var(--crm-btn-color)] h-5 w-5 cursor-pointer hover:text-[var(--crm-btnHover-color)]' onClick={() => setOpenDialog(true)} />}
            </FormLabel>

            <FormControl>
              <div className="relative">
                <button
                  type="button"
                  onClick={handleButtonClick}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm h-[36px] border rounded-md bg-background text-left bg-white ${error ? "border-destructive focus:border-destructive" : "border-gray-300"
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
                      isOpen ? "rotate-180 text-black opacity-100" : "text-black opacity-100"
                    )}
                  />
                </button>

                {isOpen && (
                  <>
                    <div
                      ref={dropdownRef}
                      className="absolute z-10 mt-1 w-full bg-background border rounded-md shadow-lg max-h-60 overflow-y-auto bg-white"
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
                              id={`option-${option.value}`}
                              checked={selectedValues.includes(option.value)}
                              className="mr-2 text-sm data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                              onCheckedChange={() => toggleOption(option.value)}
                            />
                            <Label htmlFor={`option-${option.value}`} className="text-sm cursor-pointer">{option.label}</Label>
                          </div>
                        ))
                      )}
                      {/* {addNewTag && <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="mt-2 bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white w-full flex items-center justify-center"
                        onClick={() => setOpenDropdown(name)}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add new tag
                      </Button>} */}
                    </div>
                  </>
                )}
              </div>
            </FormControl>
            <CustomFormMessage error={error as FieldError} />
            {/* <TagsDialog
              open={true}
              setOpen={() => { }}
              mode="add"
              tagsData={options}
              id={id}
              name={name}
            /> */}
          </FormItem>
        )
      }}
    />
  )
}