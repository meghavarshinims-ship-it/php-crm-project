import { useState, useEffect } from 'react'
import { Check, ChevronDown } from 'lucide-react'
// import { FaChevronDown } from 'react-icons/fa'
import clearSVG from '@/assets/clearFilter.svg'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export interface Option {
  label: string
  value: string
}

export interface SingleSelectDropdownProps {
  options: Option[]
  placeholder?: string
  label?: string
  value?: Option | null
  onChange?: (value: Option | null) => void
  clearTrigger?: boolean
  onClear?: () => void
}

export function SingleSelectDropdown({
  options,
  placeholder = 'Select',
  label,
  value = null,
  onChange,
  clearTrigger,
  onClear,
}: SingleSelectDropdownProps) {
  const [selected, setSelected] = useState<Option | null>(value)
  const [popoverOpen, setPopoverOpen] = useState(false)

  useEffect(() => {
    setSelected(value ?? null)
  }, [value])

  // reset on clearTrigger change
  useEffect(() => {
    if (clearTrigger) {
      setSelected(null)
      onChange?.(null)
      onClear?.()
    }
  }, [clearTrigger])

  const handleOptionClick = (opt: Option) => {
    setSelected(opt)
    onChange?.(opt)
    // Close the popover when an option is selected
    setPopoverOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation() // prevent opening popover
    setSelected(null)
    onChange?.(null)
  }

  return (
    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          className='flex h-10 w-[155px] justify-between border-[1.5px] border-gray-300 font-normal bg-transparent'
          style={{ borderRadius: '5px' }}
        >
          <span className='truncate'>
            {selected ? selected.label : placeholder}
          </span>

          {/* dropdown chevron */}
          <div className='flex items-center gap-2'>
            {popoverOpen ? <ChevronDown className='h-2 w-2 opacity-100 text-black rotate-180' /> : <ChevronDown className='h-2 w-2 opacity-100 text-black' />}

            {/* clear button (only show when selected) */}
            {selected && (
              <img
                src={clearSVG}
                alt='Clear'
                className='h-4 w-4 cursor-pointer'
                onClick={handleClear}
              />
            )}
          </div>
        </Button>
      </PopoverTrigger>

      <PopoverContent className='w-[200px] space-y-2 p-3'>
        {label && <h4 className='text-sm font-medium'>{label}</h4>}
        <div className='max-h-48 space-y-1 overflow-y-auto'>
          {options.map((opt) => (
            <div
              key={opt.value}
              className='hover:bg-muted/30 flex cursor-pointer items-center justify-between rounded p-1 text-sm'
              onClick={() => handleOptionClick(opt)}
            >
              {opt.label}
              {selected?.value === opt.value && (
                <Check className='text-primary h-4 w-4' />
              )}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
