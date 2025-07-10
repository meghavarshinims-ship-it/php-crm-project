
'use client'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { FaChevronDown } from 'react-icons/fa'
import { Check } from 'lucide-react'

interface Option {
  label: string
  value: string
}

interface SingleSelectDropdownProps {
  options: Option[]
  placeholder?: string
}

export function SingleSelectDropdown({
  options,
  placeholder = 'Select',
}: SingleSelectDropdownProps) {
  const [selected, setSelected] = useState<Option | null>(null)
  const [search, setSearch] = useState('')

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-auto flex justify-between font-normal border-[1.5px] border-[#334155]"
        >
          <span className="truncate">
            {selected ? selected.label : placeholder}
          </span>
          <FaChevronDown className="ml-2 h-3 w-3 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3 space-y-2">
        <Input
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="text-sm"
        />
        <div className="max-h-[120px] overflow-y-auto space-y-1">
          {filteredOptions.map((opt) => (
            <div
              key={opt.value}
              className="flex items-center justify-between p-1 text-sm hover:bg-muted/30 rounded cursor-pointer"
              onClick={() => setSelected(opt)}
            >
              {opt.label}
              {selected?.value === opt.value && (
                <Check className="w-4 h-4 text-primary" />
              )}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

