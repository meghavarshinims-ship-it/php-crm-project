'use client'

import type React from 'react'
import { useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface FilterDropdownProps {
  label: string
  value: string
  onValueChange: (value: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  className?: string
}

export function FilterDropdown({
  label,
  value,
  onValueChange,
  options,
  placeholder = 'Select...',
  className = '',
}: FilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)

  const selectedOption = options.find((option) => option.value === value)
  const displayValue = selectedOption ? selectedOption.label : placeholder
  const hasSelection = value !== '' && value !== 'All' && selectedOption
  const canClear = hasSelection

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onValueChange('')
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <div
        className={`h-12 w-fit justify-between rounded-xl border-2 bg-white px-2 shadow-sm ${className} flex items-center hover:bg-gray-50`}
      >
        <DropdownMenuTrigger asChild>
          <Button
            variant='outline'
            className='h-full max-w-4/5 border-0 px-1 py-1 outline-0 hover:bg-gray-50 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none'
          >
            {hasSelection ? (
              // Selected state: label + divider + value + clear button
              <div className='flex min-w-0 items-center gap-2'>
                <span className='text-xs font-medium text-gray-500'>
                  {label}
                </span>
                <div className='h-6 w-px bg-gray-300' />
                <span className='truncate text-xs font-semibold text-gray-900'>
                  {displayValue}
                </span>
              </div>
            ) : (
              // Unselected state: just the label
              <div className='flex min-w-0 flex-1 items-center'>
                <span className='text-xs font-semibold text-gray-900'>
                  {label}
                </span>
              </div>
            )}

            <div className='ml-2 flex flex-shrink-0 items-center gap-1'>
              <ChevronDown className='h-4 w-4 text-gray-400' />
            </div>
          </Button>
        </DropdownMenuTrigger>
        {canClear && (
          <Button
            variant='ghost'
            size='icon'
            className='ml-1 h-6 w-6 rounded-full bg-gray-100 hover:bg-gray-200'
            onClick={handleClear}
          >
            <X className='h-3 w-3 text-gray-500' />
          </Button>
        )}
      </div>
      <DropdownMenuContent align='start' className='w-48'>
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => {
              onValueChange(option.value)
              setIsOpen(false)
            }}
            className={value === option.value ? 'text-primary bg-blue-50' : ''}
          >
            {option.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
