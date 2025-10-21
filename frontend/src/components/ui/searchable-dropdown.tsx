'use client'

import * as React from 'react'
import { Check, ChevronsUpDown, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

interface Option {
  label: string
  value: string
}

interface SearchableSelectProps {
  options?: Option[]
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  className?: string
  onSearch?: (query: string) => Promise<Option[]>
  searchResults?: Option[]
  isLoading?: boolean
  debounceMs?: number
}

export function SearchableSelect({
  options = [],
  value,
  onValueChange,
  placeholder = 'Select option...',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No option found.',
  className,
  onSearch,
  searchResults = [],
  isLoading = false,
  debounceMs = 300,
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [internalLoading, setInternalLoading] = React.useState(false)

  React.useEffect(() => {
    if (!onSearch) {
      return
    }

    const timeoutId = setTimeout(async () => {
      setInternalLoading(true)
      try {
        await onSearch(searchQuery)
      } catch (error) {
        console.error('Search failed:', error)
      } finally {
        setInternalLoading(false)
      }
    }, debounceMs)

    return () => clearTimeout(timeoutId)
  }, [searchQuery, onSearch, debounceMs])

  const displayOptions = onSearch ? searchResults : options
  const showLoading = isLoading || internalLoading

  const selectedOption = displayOptions.find((option) => option.value == value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={cn(
            'w-full justify-between',
            className,
            !selectedOption && 'text-muted-foreground font-normal'
          )}
        >
          {selectedOption ? selectedOption.label : placeholder}
          <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-full p-0' align='start'>
        <Command shouldFilter={!onSearch} className='w-[var(--radix-popover-trigger-width)]'>
          <CommandInput
            placeholder={searchPlaceholder}
            value={onSearch ? searchQuery : undefined}
            onValueChange={onSearch ? setSearchQuery : undefined}
          />
          <CommandList>
            {showLoading && (
              <div className='flex items-center justify-center p-4'>
                <Loader2 className='h-4 w-4 animate-spin' />
                <span className='text-muted-foreground ml-2 text-sm'>
                  Searching...
                </span>
              </div>
            )}
            {!showLoading && (
              <>
                <CommandEmpty>{emptyMessage}</CommandEmpty>
                <CommandGroup>
                  {displayOptions.map((option) => (
                    <CommandItem
                      key={option.value}
                      value={option.label}
                      onSelect={() => {
                        onValueChange?.(
                          option.value === value ? '' : option.value
                        )
                        setOpen(false)
                        if (onSearch) {
                          setSearchQuery('')
                        }
                      }}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          value === option.value ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      {option.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

// ----------------------
// Multi Select Version
// ----------------------
export function SearchableMultiSelect({
  options = [],
  value = [],
  onValueChange,
  placeholder = 'Select options...',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No option found.',
  className,
  onSearch,
  searchResults = [],
  isLoading = false,
  debounceMs = 300,
}: Omit<SearchableSelectProps, 'value' | 'onValueChange'> & {
  value?: string[]
  onValueChange?: (value: string[]) => void
}) {
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [internalLoading, setInternalLoading] = React.useState(false)

  React.useEffect(() => {
    if (!onSearch) return
    const timeoutId = setTimeout(async () => {
      setInternalLoading(true)
      try {
        await onSearch(searchQuery)
      } catch (error) {
        console.error('Search failed:', error)
      } finally {
        setInternalLoading(false)
      }
    }, debounceMs)
    return () => clearTimeout(timeoutId)
  }, [searchQuery, onSearch, debounceMs])

  const displayOptions = onSearch ? searchResults : options
  const showLoading = isLoading || internalLoading

  const selectedOptions = displayOptions.filter((opt) =>
    value.includes(opt.value)
  )

  const handleSelect = (optionValue: string) => {
    const alreadySelected = value.includes(optionValue)
    const newValues = alreadySelected
      ? value.filter((v) => v !== optionValue)
      : [...value, optionValue]
    onValueChange?.(newValues)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={cn(
            'w-full justify-between',
            className,
            value.length === 0 && 'text-muted-foreground font-normal'
          )}
        >
          {selectedOptions.length > 0
            ? `${selectedOptions.length} selected`
            : placeholder}
          <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </Button>
      </PopoverTrigger>

      <PopoverContent className='w-full p-0' align='start'>
        <Command shouldFilter={!onSearch} className='w-[var(--radix-popover-trigger-width)]'>
          <CommandInput
            placeholder={searchPlaceholder}
            value={onSearch ? searchQuery : undefined}
            onValueChange={onSearch ? setSearchQuery : undefined}
          />
          <CommandList>
            {showLoading && (
              <div className='flex items-center justify-center p-4'>
                <Loader2 className='h-4 w-4 animate-spin' />
                <span className='text-muted-foreground ml-2 text-sm'>
                  Searching...
                </span>
              </div>
            )}
            {!showLoading && (
              <>
                <CommandEmpty>{emptyMessage}</CommandEmpty>
                <CommandGroup>
                  {displayOptions.map((option) => (
                    <CommandItem
                      key={option.value}
                      value={option.label}
                      onSelect={() => handleSelect(option.value)}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          value.includes(option.value)
                            ? 'opacity-100'
                            : 'opacity-0'
                        )}
                      />
                      {option.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
