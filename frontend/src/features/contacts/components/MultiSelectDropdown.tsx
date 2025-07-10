
'use client'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { FaChevronDown } from 'react-icons/fa'
import clearSvg from '@/assets/clearFilter.svg'

interface Option {
  label: string
  value: string
}

interface MultiSelectDropdownProps {
  options: Option[]
  label: string
  placeholder?: string
  widthClass?: string // ✅ Add this line
}

export function MultiSelectDropdown({
  options,
  label,
  placeholder = 'All',
  widthClass
}: MultiSelectDropdownProps) {
  const [selected, setSelected] = useState<string[]>([])
  const [search, setSearch] = useState('')

  const toggleOption = (value: string) => {
    setSelected((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    )
  }

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  )

  const display =
    selected.length === 0
      ? placeholder
      : selected.length === 1
        ? options.find((o) => o.value === selected[0])?.label
        : `${selected.length} selected`

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={`${widthClass ?? 'w-[160px]'} justify-between border-[1.5px] border-[#334155]`}
        >
          <span className="truncate">{label ? `${label} | ` : ''}{display}</span>
          <FaChevronDown className="ml-2 h-3 w-3 opacity-60" />
          <img src={clearSvg} alt="" className='h-4 w-4 opacity-60' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[160px] p-3 space-y-2">
        <h4 className="text-sm font-medium">{label}</h4>
        <Input
          placeholder="Search.."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="text-sm"
        />
        <div className="max-h-[150px] overflow-y-auto space-y-1">
          {filtered.map((opt) => (
            <div
              key={opt.value}
              className="flex items-center gap-2 p-1 hover:bg-muted/30 rounded cursor-pointer"
              onClick={() => toggleOption(opt.value)}
            >
              <Checkbox checked={selected.includes(opt.value)} />
              <span className="text-sm">{opt.label}</span>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
