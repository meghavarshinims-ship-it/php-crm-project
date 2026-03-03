import { useState, useMemo } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Command, CommandGroup, CommandItem } from '@/components/ui/command'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { AlertCircle, X } from 'lucide-react'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import { useTranslation } from 'react-i18next'

type Option = {
  id: string | number | null
  name: string
}

interface MultiSelectProps {
  label: string
  options: Option[]
  value: string[]
  onChange: (value: string[]) => void
  required?: boolean
  error?: string
  placeholder?: string
  width?: string
  searchValue?: string
  setSearch?: (value: string) => void
  autoClose?: boolean
}

const MultiSelect = ({
  label,
  options,
  value = [],
  onChange,
  required = false,
  error,
  placeholder,
  width = "w-fit",
  searchValue,
  setSearch,
  autoClose = false
}: MultiSelectProps) => {
  const [open, setOpen] = useState(false)
  // Internal search state if parent doesn't provide
  const [internalSearch, setInternalSearch] = useState('')
  const currentSearch = searchValue !== undefined ? searchValue : internalSearch
  const { t } = useTranslation();
  const handleSearch = (val: string) => {
    if (setSearch) setSearch(val)
    else setInternalSearch(val)
  }

  const toggleOption = (id: string) => {
    const next = value.includes(id)
      ? value.filter((v) => v !== id)
      : [...value, id]
    onChange(next)
    if (autoClose) {
      setOpen(false)
    }
  }

  const removeItem = (id: string, e?: any) => {
    e?.stopPropagation()
    e?.preventDefault()
    onChange(value.filter((v) => v !== id))
  }

  // Filtered options memoized
  const filteredOptions = useMemo(() => {
    return options.filter(opt =>
      opt.name.toLowerCase().includes(currentSearch.toLowerCase())
    )
  }, [options, currentSearch])

  return (
    <div className='space-y-2'>
      {label && (
        <Label className='gap-1'>
          {label} {required && <span className='text-red-500'>*</span>}
        </Label>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant='outline'
            role='combobox'
            className={`min-h-[36px] max-h-[80px] h-auto overflow-auto w-full flex-wrap justify-start gap-2 py-1 min-w-[-webkit-fill-available] ${!label ? `rounded-[5px] border-[1.5px] border-gray-300 ${width} min-h-[40px] overflow-auto` : ''
              }`}
          >
            {value.length > 0 ? (

              value.map((id) => {
                const opt = options.find((o) => String(o.id) === id)
                return (
                  <span
                    key={id}
                    className='flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-sm text-blue-800'
                  >
                    {opt?.name}
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => removeItem(id, e)}
                      onPointerDown={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') removeItem(id, e)
                      }}
                      className="ml-1 text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </span>
                  </span>
                )
              })

            ) : (
              <span
                className={
                  label
                    ? 'text-muted-foreground/70'
                    : 'text-[#0a1d2e] font-normal'
                }
              >
                {t('common.select')} {placeholder ?? label}
              </span>
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent className='w-[var(--radix-popover-trigger-width)] p-0'>
          <Command>
            <CommandGroup>
              <div className='p-2 max-h-[150px] overflow-auto'>
                <input
                  placeholder={`${t('common.search')} ${label || t('common.options')}`}
                  value={currentSearch}
                  onChange={(e) => handleSearch(e.target.value)}
                  className='w-full rounded border p-1 text-sm'
                />

              </div>

              {filteredOptions.length > 0 ? (
                filteredOptions.map((opt) => {
                  const id = String(opt.id)
                  const selected = value.includes(id)
                  return (
                    <CommandItem
                      key={id}
                      onSelect={() => toggleOption(id)}
                      className='flex items-center gap-2'
                    >
                      <Checkbox
                        checked={selected}
                        onCheckedChange={() => toggleOption(id)}
                        className="peer border-gray-300 dark:bg-input/30 dark:data-[state=checked]:bg-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 rounded-[4px] border shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                      />
                      <span className='cursor-pointer'>{opt.name}</span>
                    </CommandItem>
                  )
                })
              ) : (
                <div className='px-4 py-2 text-sm text-muted-foreground'>
                  {t('common.no_data_found')}
                </div>
              )}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>

      {error && (
        <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
          <AlertCircle className='h-4 w-4' />
          {error}
        </p>
      )}
    </div>
  )
}

export default MultiSelect
