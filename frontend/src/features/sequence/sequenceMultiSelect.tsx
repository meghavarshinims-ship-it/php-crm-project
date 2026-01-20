
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ChevronDown } from "lucide-react";

type Option = {
  label: string;
  value: string;
};

interface MultiSelectProps {
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
}

export function MultiSelect({
  options,
  value,
  onChange,
  placeholder = "Select options",
}: MultiSelectProps) {
  console.log("selected data",options,value,
)
  const safeValue = Array.isArray(value) ? value : [];

const toggleValue = (val: string) => {
  if (safeValue.includes(val)) {
    onChange(safeValue.filter((v) => v !== val));
  } else {
    onChange([...safeValue, val]);
  }
};

const selectedLabels = options
  .filter((opt) => safeValue.includes(opt.value))
  .map((opt) => opt.label)
  .join(", ");



  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-between font-normal bg-white"
        >
          <span className="truncate">
            {selectedLabels || placeholder}
          </span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[338px] p-2  z-[99999999999]">
        <div className="space-y-2">
          {options.map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2 cursor-pointer rounded-sm px-2 py-1 hover:bg-muted"
            >
              <Checkbox
                checked={safeValue.includes(opt.value)}
                onCheckedChange={() => toggleValue(opt.value)}
              />
              <span className="text-sm">{opt.label}</span>
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
