import { FormField, FormItem, FormLabel, FormControl } from "@/components/ui/form"
import { Checkbox } from "@/components/ui/checkbox"
import { CustomFormMessage } from "./FormMessage"
import type { UseFormReturn, FieldError, Path, FieldValues } from "react-hook-form"

interface Props<T extends FieldValues> {
  name: Path<T>
  label: string
  form: UseFormReturn<T>
  required?: boolean
  triggerFields?: Path<T>[]
  onChangeExtra?: (val: boolean) => void
}

export const CheckboxField = <T extends FieldValues>({
  name,
  label,
  form,
  required = false,
  triggerFields,
  onChangeExtra,
}: Props<T>) => {
  return (
    <FormField
      control={form.control}
      name={name}
      rules={
        required
          ? {
            validate: (val: unknown) =>
              !!val || "This checkbox is required",
          }
          : undefined
      }
      render={({ field, fieldState: { error } }: { field: any, fieldState: { error?: FieldError } }) => (
        <FormItem className="flex flex-row items-center space-y-0 relative">
          <FormControl>
            <Checkbox
              checked={!!field.value}
              onCheckedChange={(val) => {
                field.onChange(val)
                if (triggerFields?.length) {
                  form.trigger(triggerFields)
                }
                if (onChangeExtra) {
                  onChangeExtra(!!val)
                }
                //     if (name === 'isPreferredRealtor') {
                //      // setShowPreferredFields(val as boolean)
                //      form.setValue('isPreferredRealtor', val as boolean)
                //      if (!val) {
                //        form.resetField('realtorFirstName')
                //        form.resetField('realtorLastName')
                //        form.resetField('realtorEmail')
                //        form.resetField('realtorPhone')
                //      }
                //    }
              }}
              className="data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
            />
          </FormControl>
          <FormLabel className="text-foreground font-normal cursor-pointer">{label}</FormLabel>
          <CustomFormMessage error={error as FieldError} />
        </FormItem>
      )}
    />
  )
}
