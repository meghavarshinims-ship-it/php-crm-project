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
  value?: any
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
  const [selectedOptionCache, setSelectedOptionCache] = React.useState<{
    label: string
    value: string
  } | null>(null)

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

  let selectedOption: any = displayOptions.find((option) => option.value == value)
  if (!selectedOption && value && selectedOptionCache?.value == value) {
    selectedOption = selectedOptionCache
  }

  React.useEffect(() => {
    const foundOption = displayOptions.find((option) => option.value == value)
    if (foundOption) {
      setSelectedOptionCache(foundOption)
    }
  }, [value, displayOptions])

  // Create final display list: merge selected option with current results if needed
  const finalDisplayOptions = React.useMemo(() => {
    // If selected option exists but not in display options, prepend it
    if (
      selectedOption &&
      !displayOptions.find((opt) => opt.value == selectedOption.value)
    ) {
      return [selectedOption, ...displayOptions]
    }
    return displayOptions
  }, [displayOptions, selectedOption])

  React.useEffect(() => {
    if (!open) {
      setSearchQuery('')
    }
  }, [open])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={cn(
            'w-full justify-between bg-white border  border-gray-300 shadow-sm',
            className,
            !selectedOption && 'text-muted-foreground font-normal'
          )}
        >
          {selectedOption ? selectedOption.label : placeholder}
          <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-full p-0' align='start' onWheel={(e) => e.stopPropagation()}>
        <Command
          shouldFilter={!onSearch}
          className='w-[var(--radix-popover-trigger-width)]'
        >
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
                  {finalDisplayOptions.map((option) => (
                    <CommandItem
                      key={option.value}
                      value={option.value}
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

  // ✅ Cache previously selected options so they don't disappear when search changes
  const [selectedOptionsCache, setSelectedOptionsCache] = React.useState<
    { label: string; value: string }[]
  >([])

  // 🔍 Debounced search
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

  // ✅ Find currently selected options from display or cache
  const selectedOptions = React.useMemo(() => {
    const found = displayOptions.filter((opt) => value.includes(opt.value))
    const cached = selectedOptionsCache.filter((opt) =>
      value.includes(opt.value)
    )

    // Merge unique values (cache ensures previously selected stay visible)
    const merged = [...cached]
    for (const f of found) {
      if (!merged.some((m) => m.value === f.value)) {
        merged.push(f)
      }
    }
    return merged
  }, [value, displayOptions, selectedOptionsCache])

  // ✅ Update cache only when new options are found (prevent infinite loop)
  React.useEffect(() => {
    setSelectedOptionsCache((prev) => {
      // Convert previous cache to a map for quick lookup
      const existing = new Set(prev.map((p) => p.value));

      // Add only options not already in cache
      const newItems = displayOptions.filter(
        (opt) => value.includes(opt.value) && !existing.has(opt.value)
      );

      // If no new items, return existing cache
      if (newItems.length === 0) return prev;

      return [...prev, ...newItems];
    });
  }, [displayOptions, value]);
  // Removed selectedOptionsCache from dependencies

  // ✅ Merge selected options with current display list for consistent rendering
  const finalDisplayOptions = React.useMemo(() => {
    const missingSelected = selectedOptions.filter(
      (sel) => !displayOptions.some((opt) => opt.value === sel.value)
    )
    return [...missingSelected, ...displayOptions]
  }, [displayOptions, selectedOptions])

  const handleSelect = (optionValue: string) => {
    const alreadySelected = value.includes(optionValue)
    const newValues = alreadySelected
      ? value.filter((v) => v !== optionValue)
      : [...value, optionValue]
    onValueChange?.(newValues)
  }

  // Clear search when closing
  React.useEffect(() => {
    if (!open) {
      setSearchQuery('')
    }
  }, [open])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={cn(
            'w-full justify-between bg-white border border-gray-300 shadow-sm',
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

      <PopoverContent className='w-full p-0' align='start' onWheel={(e) => e.stopPropagation()}>
        <Command
          shouldFilter={!onSearch}
          className='w-[var(--radix-popover-trigger-width)]'
        >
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
                  {finalDisplayOptions.map((option) => (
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