import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
} from "@/components/ui/form"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
  SelectItem,
} from "@/components/ui/select"
import { CustomFormMessage } from "./FormMessage"
import type { Contact } from "@/types/contact"
import type { UseFormReturn, FieldError } from "react-hook-form"

interface Option {
  label: string
  value: string
}

interface Props {
  name: keyof Contact
  label: string
  placeholder: string
  options: Option[]
  form: UseFormReturn<Contact>
  onValueChange?: (val: string) => void
//   disabled?: boolean; 
}

export const SelectField = ({
  name,
  label,
  placeholder,
  options,
  form,
  onValueChange,
}: Props) => {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState: { error } }) => (
        <FormItem>
          <FormLabel className="text-foreground font-normal">
            {label.replace("*", "")}
            {label.includes("*") && (
              <span className="text-destructive ml-1">*</span>
            )}
          </FormLabel>
          <FormControl>
            <Select
              onValueChange={(val) => {
                field.onChange(val)           // Always update form state
                onValueChange?.(val)          // Only call if passed
            }}
            value={String(field.value ?? "")}
            // disabled={options.length === 0}
            >
              <SelectTrigger
                className={`w-full ${error ? "border-destructive" : ""}`}
              >
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
              <SelectContent>
                {options.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormControl>
          <CustomFormMessage error={error as FieldError} />
        </FormItem>
      )}
    />
  )
}
