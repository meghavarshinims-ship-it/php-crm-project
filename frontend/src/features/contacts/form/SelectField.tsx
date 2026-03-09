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
import type { UseFormReturn, FieldError, Path, FieldValues } from "react-hook-form"
import { useState } from "react"
import { useTranslation } from "react-i18next"


interface Option {
  label: string
  value: string
}

interface Props<T extends FieldValues> {
  name: Path<T>
  label: string
  placeholder: any
  options: Option[]
  form: UseFormReturn<T>
  className?: string
  onValueChange?: (val: string) => void
  disabled?: boolean;
  rules?: any
  loading?: boolean
}

export const SelectField = <T extends FieldValues>({
  name,
  label,
  placeholder,
  options,
  form,
  rules,
  loading,
  onValueChange,
  disabled = false,
}: Props<T>) => {

  const { t } = useTranslation()
  const [searchTerm, setSearchTerm] = useState('');
  const filteredOptions = options.filter(opt =>
    opt.label.toLowerCase().includes(searchTerm.toLowerCase())
  );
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
                disabled={disabled}
                onValueChange={(val) => {
                  field.onChange(val)
                  onValueChange?.(val)
                }}
                value={String(field.value ?? "")}
              // disabled={options.length === 0}
              >
                <SelectTrigger
                  className={`w-full [&>svg]:!text-black [&>svg]:opacity-100 ${error ? "border-destructive" : ""}`}
                >
                  <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  <div className="px-4 py-2 sticky top-[-5px] bg-white z-10">
                    <input
                      className="w-full border rounded p-1 text-sm"
                      placeholder={t('common.searching')}
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                    />
                  </div>
                  {loading ? (
                    <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                      <p className="mt-2 text-gray-600 text-sm">Loading...</p>
                    </div>
                  ) : filteredOptions.length > 0 ? (
                    filteredOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-muted-foreground text-sm">
                      {t('common.no_data_found')}
                    </div>
                  )}
                </SelectContent >
              </Select >
              <CustomFormMessage error={error as FieldError} />
            </div >
          </FormControl >
        </FormItem >
      )}
    />
  )
}
