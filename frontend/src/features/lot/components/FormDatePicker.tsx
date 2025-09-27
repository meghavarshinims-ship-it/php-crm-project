// FormDatePicker.tsx
import React, { useState } from "react";
import { Controller, Control } from "react-hook-form";
import { FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react"; // Shadcn icon

interface FormDatePickerProps {
  name: string;
  label: string;
  placeholder?: string;
  control: Control<any>; // react-hook-form control
}

export const FormDatePicker: React.FC<FormDatePickerProps> = ({
  name,
  label,
  placeholder,
  control,
}) => {
  const [open, setOpen] = useState(false);

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${month}/${day}/${year}`;
  };

  return (
    <FormItem>
      <FormLabel>{label}</FormLabel>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <div className="relative w-full">
                <Input
                  {...field}
                  value={field.value ? formatDate(field.value) : ""}
                  placeholder={!field.value ? placeholder : ""}
                  readOnly
                  className="cursor-pointer text-left pr-10"
                />
                <CalendarIcon
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                  size={18}
                />
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={field.value || undefined}
                onSelect={(date) => {
                  field.onChange(date || null);
                  setOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>
        )}
      />
    </FormItem>
  );
};
