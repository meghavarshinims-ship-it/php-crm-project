import React, { useState } from "react";
import { Controller, Control } from "react-hook-form";
import { FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, AlertCircle } from "lucide-react";


interface FormDatePickerProps {
  name: string;
  label: string;
  placeholder?: string;
  control: Control<any>;
}


// Format Date to MM/DD/YYYY for input
const formatDate = (date?: Date) => {
  if (!date) return "";
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
};

const parseDate = (value?: string | Date | null): Date | undefined => {
  if (!value) return undefined;
  if (value instanceof Date) return new Date(value); // keep full date

  const datePart = value.split("T")[0]; // "YYYY-MM-DD"
  const [year, month, day] = datePart.split("-").map(Number);
  if (year && month && day) return new Date(year, month - 1, day);

  const d = new Date(value);
  return isNaN(d.getTime()) ? undefined : d;
};

// Convert Date to YYYY-MM-DD in local time
const formatDateForBackend = (date: Date) => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export const FormDatePicker: React.FC<FormDatePickerProps> = ({
  name,
  label,
  placeholder,
  control,

}) => {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<Date | undefined>(undefined);

  return (
    <FormItem>
      <FormLabel>{label}</FormLabel>
      <Controller
        name={name}
        control={control}
        render={({ field , fieldState}) => {
          const selectedDate = parseDate(field.value);

          // Initialize month on first render
          if (!month && selectedDate) setMonth(selectedDate);

          return (
           <><Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <div className="relative w-full">
                  <Input
                    value={formatDate(selectedDate)}
                    placeholder={placeholder}
                    readOnly
                    onClick={() => setOpen(true)}
                    className="font-funnel w-full cursor-pointer"
                  />
                  <CalendarIcon
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    size={18}
                  />
                </div>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  month={month}
                  onMonthChange={setMonth}
               //   captionLayout="dropdown"
                  onSelect={(date) => {
  if (!date) return;
  field.onChange(formatDateForBackend(date)); // local date, no shift
  setMonth(date);
  setOpen(false);
}}

                />
              </PopoverContent>
            </Popover>
                    {fieldState?.error && (
        <p className="text-destructive mt-1 flex items-center gap-1 text-xs">
          <AlertCircle className="h-4 w-4" />
          {fieldState.error.message}
        </p>
      )}
            </>
          );
        }}
      />

   

    
    </FormItem>
  );
};
