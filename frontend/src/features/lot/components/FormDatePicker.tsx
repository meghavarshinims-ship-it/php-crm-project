import React, { useState } from "react";
import { Controller, Control } from "react-hook-form";
import { FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";

interface FormDatePickerProps {
  name: string;
  label: string;
  placeholder?: string;
  control: Control<any>;
}

// Convert API string (YYYY-MM-DD or YYYY-MM-DD HH:mm:ss) to Date at local midnight
const parseDate = (value?: string | Date | null) => {
  if (!value) return undefined;
  if (value instanceof Date) return new Date(value.getFullYear(), value.getMonth(), value.getDate());

  // Extract only date part
  const datePart = value.split(" ")[0]; // "YYYY-MM-DD"
  const parts = datePart.split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    return new Date(year, month, day);
  }

  const d = new Date(value);
  if (!isNaN(d.getTime())) return new Date(d.getFullYear(), d.getMonth(), d.getDate());

  return undefined;
};

// Format date for input display MM/DD/YYYY
const formatDate = (date?: Date) => {
  if (!date) return "";
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
};

export const FormDatePicker: React.FC<FormDatePickerProps> = ({
  name,
  label,
  placeholder,
  control,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <FormItem>
      <FormLabel>{label}</FormLabel>
      <Controller
        name={name}
        control={control}
        render={({ field }) => {
          const selectedDate = parseDate(field.value);

          return (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <div className="relative w-full">
                  <Input
                    {...field}
                    value={formatDate(selectedDate)}
                    placeholder={placeholder}
                    readOnly
                    className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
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
                  selected={selectedDate}
                  onSelect={(date) => {
                    field.onChange(date || null);
                    setOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>
          );
        }}
      />
    </FormItem>
  );
};
