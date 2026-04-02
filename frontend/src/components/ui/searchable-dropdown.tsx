'use client'

import * as React from 'react'
import { Check, ChevronDown, FileX2, Loader2, Plus } from 'lucide-react'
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
import { Separator } from './separator'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useTranslation } from 'react-i18next'


export interface SearchableSelectProps {
  options?: Array<{ label: string; value: string }>
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  className?: string
  onSearch?: (query: string) => Promise<any>
  searchResults?: Array<{ label: string; value: string }>
  isLoading?: boolean
  debounceMs?: number
  allowAdd?: boolean
  addNewLabel?: string
  onAddNew?: (searchQuery: string) => void
  // Extended props
  open?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  // Pagination props
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  onScrollEnd?: () => void
  showTooltip?: boolean
}


export function SearchableSelect({
  options = [],
  value,
  onValueChange,
  placeholder = 'Select option...',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No data available',
  className,
  onSearch,
  searchResults = [],
  isLoading = false,
  debounceMs = 300,
  allowAdd = false,
  addNewLabel = 'Add new',
  onAddNew,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  disabled = false,
  hasNextPage = false,
  isFetchingNextPage = false,
  onScrollEnd,
  showTooltip = false
}: SearchableSelectProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false)

  const open = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen
  const setOpen = setControlledOpen !== undefined ? setControlledOpen : setUncontrolledOpen

  const [searchQuery, setSearchQuery] = React.useState('')
  const [internalLoading, setInternalLoading] = React.useState(false)
  const [isCreating, setIsCreating] = React.useState(false)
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
  const showLoading = isLoading || internalLoading || isCreating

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
  // Old code backup
  // const finalDisplayOptions = React.useMemo(() => {
  //   if (
  //     selectedOption &&
  //     !displayOptions.find((opt) => opt.value == selectedOption.value)
  //   ) {
  //     return [selectedOption, ...displayOptions]
  //   }
  //   return displayOptions
  // }, [displayOptions, selectedOption])

  // new code 
  const finalDisplayOptions = React.useMemo(() => {
    // If user is searching → do NOT force include selected option
    if (searchQuery.trim() !== '') {
      return displayOptions
    }
    // If no search → keep selected option visible
    if (
      selectedOption &&
      !displayOptions.find((opt) => opt.value == selectedOption.value)
    ) {
      return [selectedOption, ...displayOptions]
    }
    return displayOptions
  }, [displayOptions, selectedOption, searchQuery])

  React.useEffect(() => {
    if (!open) {
      setSearchQuery('')
    }
  }, [open])

  // Check if we should show the "Add new" option
  const showAddNew = allowAdd &&
    onAddNew &&
    searchQuery.trim() !== '' &&
    finalDisplayOptions.length === 0 &&
    !showLoading

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={cn(
            'w-full justify-between bg-white border border-gray-300',
            className,
            !selectedOption && 'text-muted-foreground font-medium'
          )}
          disabled={disabled}
        >
          {showTooltip ? <Tooltip>
            <TooltipTrigger asChild>
              <span className="truncate">
                {selectedOption ? String(selectedOption.label) : placeholder}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p>{selectedOption ? String(selectedOption.label) : placeholder}</p>
            </TooltipContent>
          </Tooltip> :
            <span className="truncate font-medium">
              {selectedOption ? String(selectedOption.label) : placeholder}
            </span>
          }
          <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-100 text-black' />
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
          <CommandList className='max-h-40'>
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
                {showAddNew ? (
                  <div className='py-6'>
                    <div className='flex flex-col items-center justify-center text-center px-4 mb-4'>
                      <div className='rounded-full bg-muted p-3 mb-3'>
                        <FileX2 className='h-6 w-6 text-muted-foreground' />
                      </div>
                      <p className='text-sm font-medium text-muted-foreground'>
                        No Data Available
                      </p>
                    </div>
                    <Separator />
                    <div className='px-2 mt-3'>
                      <CommandItem
                        onSelect={async () => {
                          setIsCreating(true)
                          try {
                            await onAddNew?.(searchQuery)
                            setOpen(false)
                            setSearchQuery('')
                          } catch (error) {
                            console.error('Failed to create:', error)
                          } finally {
                            setIsCreating(false)
                          }
                        }}
                        className='cursor-pointer justify-center items-center'
                      >
                        <Plus className='h-12 w-12 text-primary' />
                        <span className='text-primary font-medium text-xs'>
                          <p className='text-sm'>{searchQuery}</p>
                          <p className='text-xs'>({addNewLabel})</p>
                        </span>
                      </CommandItem>
                    </div>
                  </div>
                ) : (
                  <>
                    <CommandEmpty>{emptyMessage}</CommandEmpty>
                    <CommandGroup>
                      {finalDisplayOptions.map((option) => (
                        <CommandItem
                          className={`cursor-pointer ${option.value === value ? 'bg-[#F3F4F8] data-[selected=true]:bg-[#F3F4F8]' : ''}`}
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
                              'mr-2 h-4 w-4 hidden',
                              value === option.value ? 'opacity-0' : 'opacity-0'
                              //value === option.value ? 'opacity-100' : 'opacity-0'
                            )}
                          />
                          {String(option.label)}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </>
                )}
              </>
            )}
            {!showLoading && hasNextPage && (
              <div
                ref={(node) => {
                  if (node && !isFetchingNextPage && onScrollEnd) {
                    const observer = new IntersectionObserver((entries) => {
                      if (entries[0].isIntersecting) {
                        onScrollEnd()
                      }
                    })
                    observer.observe(node)
                    return () => observer.disconnect()
                  }
                }}
                className='py-2 flex justify-center w-full'
              >
                {isFetchingNextPage ? (
                  <Loader2 className='h-4 w-4 animate-spin text-muted-foreground' />
                ) : (
                  <div className='h-1' />
                )}
              </div>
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
  emptyMessage = 'No data available',
  className,
  onSearch,
  searchResults = [],
  isLoading = false,
  debounceMs = 300,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  disabled = false,
}: Omit<SearchableSelectProps, 'value' | 'onValueChange'> & {
  value?: string[]
  onValueChange?: (value: string[]) => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false)

  const open = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen
  const setOpen = setControlledOpen !== undefined ? setControlledOpen : setUncontrolledOpen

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

  // ✅ Update cache when display options change or value changes
  React.useEffect(() => {
    setSelectedOptionsCache((prevCache) => {
      // Get currently selected values as a Set for quick lookup
      const selectedSet = new Set(value || [])

      // Start with items from displayOptions that are selected
      const newCache = new Map<string, { label: string; value: string }>()

      // Add all currently selected items from displayOptions
      displayOptions.forEach(opt => {
        if (selectedSet.has(opt.value)) {
          newCache.set(opt.value, opt)
        }
      })

      // Keep items from previous cache that are still selected but not in displayOptions
      prevCache.forEach(item => {
        if (selectedSet.has(item.value) && !newCache.has(item.value)) {
          newCache.set(item.value, item)
        }
      })

      // Convert Map back to array
      const newCacheArray = Array.from(newCache.values())

      // Only update if something actually changed
      if (newCacheArray.length !== prevCache.length ||
        !newCacheArray.every((item, idx) =>
          prevCache[idx] && prevCache[idx].value === item.value
        )) {
        return newCacheArray
      }

      return prevCache
    })
  }, [displayOptions, value])

  // ✅ Find currently selected options from cache
  const selectedOptions = React.useMemo(() => {
    const valueSet = new Set(value || [])
    return selectedOptionsCache.filter(opt => valueSet.has(opt.value))
  }, [value, selectedOptionsCache])

  // ✅ Merge selected options with current display list for consistent rendering
  const finalDisplayOptions = React.useMemo(() => {
    const displayMap = new Map(displayOptions.map(opt => [opt.value, opt]))
    const missingSelected = selectedOptions.filter(
      (sel) => !displayMap.has(sel.value)
    )
    return [...missingSelected, ...displayOptions]
  }, [displayOptions, selectedOptions])

  const handleSelect = React.useCallback((optionValue: string) => {
    const currentValue = value || []
    const alreadySelected = currentValue.includes(optionValue)
    const newValues = alreadySelected
      ? currentValue.filter((v) => v !== optionValue)
      : [...currentValue, optionValue]

    onValueChange?.(newValues)
  }, [value, onValueChange])

  // Clear search when closing
  React.useEffect(() => {
    if (!open) {
      setSearchQuery('')
    }
  }, [open])
  const { t } = useTranslation();
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={cn(
            'w-full justify-between bg-white border border-gray-300',
            className,
            (value?.length || 0) === 0 && 'text-muted-foreground font-normal'
          )}
          disabled={disabled}
        >
          {selectedOptions.length > 0
            ? `${selectedOptions.length} ${t("common.selected")}`
            : placeholder}
          <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-100 text-black' />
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
                  {finalDisplayOptions.map((option) => {
                    const isSelected = (value || []).includes(option.value)
                    return (
                      <CommandItem
                        key={option.value}
                        value={option.label}
                        onSelect={() => handleSelect(option.value)}
                        className='cursor-pointer'
                      >
                        {/* <Check
                          className={cn(
                            'mr-2 h-4 w-4',
                            isSelected ? 'opacity-100' : 'opacity-0'
                          )}
                        /> */}
                        <div
                          className={cn(
                            "mr-2 flex h-4 w-4 min-w-4 items-center justify-center rounded border border-[var(--crm-btn-color)] text-[var(--crm-btn-color)] bg-white",
                          )}
                        >
                          {isSelected && (
                            <Check className="scale-125 bg-white rounded border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]" />
                          )}
                        </div>
                        {option.label}
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}