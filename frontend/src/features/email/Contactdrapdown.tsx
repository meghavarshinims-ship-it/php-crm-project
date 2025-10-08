// use “ContactDropdown.tsx” (capital C, D) on disk

import * as React from "react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";


export type EmailOption = {
  id: number;
  value: string;
  label: string;
};

export interface SearchableDropdownProps {
  options: EmailOption[];
  value: EmailOption | EmailOption[] | null;
  onChange: (opt: EmailOption | EmailOption[] | null) => void;
  placeholder?: string;
  multiple?: boolean;
}

export function SearchableDropdown({
  options,
  value,
  onChange,
  placeholder = "Select...",
  multiple = false,
}: SearchableDropdownProps) {
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const [triggerWidth, setTriggerWidth] = React.useState<number | undefined>(undefined);

  React.useEffect(() => {
    if (triggerRef.current) {
      setTriggerWidth(triggerRef.current.offsetWidth);
    }
  }, [triggerRef.current, open]);

  const isSelected = (opt: EmailOption) => {
    if (multiple && Array.isArray(value)) {
      return value.some((v) => v.id === opt.id && v.value === opt.value);
    }
    return !multiple && (value as EmailOption | null)?.id === opt.id && (value as EmailOption | null)?.value === opt.value;
  };

  const handleSelect = (opt: EmailOption) => {
    if (multiple) {
      const arr = (value as EmailOption[]) || [];
      if (isSelected(opt)) {
        onChange(arr.filter((v) => v.id !== opt.id));
      } else {
        onChange([...arr, opt]);
      }
    } else {
      onChange(opt);
      setOpen(false);
    }
  };
const displayLabel = () => {
  if (multiple && Array.isArray(value)) {
    if (value.length === 0) return null;
    return value.map((v) => v.label);
  }
  return (value as EmailOption | null)?.label || null;
};

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          className="w-full py-2 px-3 border rounded flex justify-between items-center"
        >
          {displayLabel() || placeholder}
          <ChevronsUpDown className="w-4 h-4 ml-2" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={4}
        style={{
          width: triggerWidth ?? "100%",
        }}
        className="p-0"
      >
        <Command>
          <CommandInput placeholder="Type to search..." />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            {options.map((opt) => (
              <CommandItem key={opt.id} onSelect={() => handleSelect(opt)}>
                {opt.label}
                {isSelected(opt) && <Check className="ml-auto w-4 h-4" />}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
