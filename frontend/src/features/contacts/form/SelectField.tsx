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
  rules?: any
}

export const SelectField = ({
  name,
  label,
  placeholder,
  options,
  form,
  rules,
  onValueChange,
}: Props) => {
  return (
    <FormField
      control={form.control}
      name={name}
      rules={rules}
      render={({ field, fieldState: { error } }) => (
        <FormItem>
          <FormLabel className="text-foreground font-semibold">
            <span className="text-black">{label.replace("*", "")}</span>
            {label.includes("*") && (
              <span className="text-destructive">*</span>
            )}
          </FormLabel>
          <FormControl>
            <div className="relative">
              <Select
                onValueChange={(val) => {
                  field.onChange(val)
                  onValueChange?.(val)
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
                  {options.length > 0 ? (
                    options.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-muted-foreground text-sm">
                      No data found
                    </div>
                  )}
                </SelectContent>
              </Select>
              <CustomFormMessage error={error as FieldError} />
            </div>
          </FormControl>
        </FormItem>
      )}
    />
  )
}
