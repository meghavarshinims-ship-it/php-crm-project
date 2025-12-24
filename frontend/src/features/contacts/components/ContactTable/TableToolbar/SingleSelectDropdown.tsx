
'use client'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { useEffect, useState } from 'react'
import { FaChevronDown } from 'react-icons/fa'
import { Check } from 'lucide-react'
import { useContactStore } from '@/stores/contactStore'
import { toast } from '@/lib/toast-utils'
import { useTranslation } from 'react-i18next'

interface Option {
  label: string
  value: string | number
}

interface SingleSelectDropdownProps {
  options: Option[]
  placeholder?: string
  label?: string
  clearAllFiltersObj?: {
    clearAllFilters: undefined | boolean
    setClearAllFilters: React.Dispatch<React.SetStateAction<undefined | boolean>>
  }
}

export function SingleSelectDropdown({
  options,
  placeholder = 'Select',
  label,
  clearAllFiltersObj,
}: SingleSelectDropdownProps) {
  const [selected, setSelected] = useState<Option | null>(null)
  const clearAll = clearAllFiltersObj?.clearAllFilters;
  const setClearAll = clearAllFiltersObj?.setClearAllFilters;
  const { t } = useTranslation();


  const setSelectedFilters = useContactStore((state) => state.setSelectedFilters)
  const setSelectedStatus = useContactStore((state) => state.setSelectedStatus)

  useEffect(() => {
    if (clearAll === true) {
      setSelected(null);
      setClearAll?.(undefined);
      setSelectedFilters(null);
      setSelectedStatus(null);
      toast.success(t('contact.filters_cleared'), { duration: 3000 });
      return;
    }
    if (selected && selected.value !== '') {
      setSelectedFilters({ 'label': label || '', 'value': [String(selected.value)] })
      toast.success(
        t('contact.filtered_by', { label: label || '', value: selected.label }),
        { duration: 3000 }
      );
    }
  }, [clearAll, selected, label, setClearAll, setSelectedFilters, setSelectedStatus, t])



  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-auto flex justify-between font-normal border-[1.5px] border-gray-300"
          style={{borderRadius: '5px'}}
        >
          <span className="truncate">
            {selected ? selected.label : placeholder}
          </span>
          <FaChevronDown className="ml-2 h-3 w-3 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-3 space-y-2 w-auto">
        {label && <h4 className="text-sm font-medium">{label}</h4>}
        {/* <Input
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="text-sm"
        /> */}
        <div className=" overflow-y-auto space-y-1">
          {options.map((opt) => (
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

