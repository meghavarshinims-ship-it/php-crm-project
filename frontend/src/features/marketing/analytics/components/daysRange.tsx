
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { ChevronDown } from "lucide-react"
import { useState } from "react"

export default function DateRangeDropdown() {
  const [range, setRange] = useState("Last 7 Days")

  const options = [
    "Today",
    "Last 7 Days",
    "Last 14 Days",
    "Last 30 Days",
    "This Month",
    "Custom Range",
  ]

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
          {range}
          <ChevronDown className="h-3 w-3" />
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-40 p-1">
        {options.map((item) => (
          <button
            key={item}
            onClick={() => setRange(item)}
            className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded"
          >
            {item}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}
