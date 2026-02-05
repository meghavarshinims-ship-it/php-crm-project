import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { ChevronDown } from "lucide-react"
import { useState } from "react"

export default function ContactTagDropdown() {
  const [tag, setTag] = useState("Choose Contacts")

  const tagOptions = [
    "Interested",
    "Not Interested",
    "Follow Up",
    "Customer",
    "Lead",
    "VIP",
  ]

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
          {tag}
          <ChevronDown className="h-3 w-3" />
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-48 p-1">
        {tagOptions.map((item) => (
          <button
            key={item}
            onClick={() => setTag(item)}
            className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded"
          >
            {item}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}
