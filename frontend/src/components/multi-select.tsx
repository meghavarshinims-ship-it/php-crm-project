import { Checkbox } from '@/components/ui/checkbox'
import { Command, CommandGroup, CommandItem } from '@/components/ui/command'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { X } from 'lucide-react'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'


type Option = {
  id: string | number | null
  name: string
}


interface MultiSelectProps {
  label: string
  options: Option[]
  value: string[] // <-- controlled value from parent
  onChange: (value: string[]) => void // <-- like setValue(fieldName, newValue)
  required?: boolean
  error?:string
  placeholder?:string
}

const MultiSelect = ({
  label,
  options,
  value = [],
  onChange,
  required = false,
  error,
  placeholder
}: MultiSelectProps) => {
  const toggleOption = (id: string) => {
    const next = value.includes(id)
      ? value.filter((v) => v !== id)
      : [...value, id]
    onChange(next)
  }

  const removeItem = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation()
    e?.preventDefault()
    onChange(value.filter((v) => v !== id))
  }

  return (
    <div className='space-y-2'>
      {label && <Label>
        {label}
        {required && <span className='ml-1 text-red-500'>*</span>}
      </Label> }

      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant='outline'
            role='combobox'
            className='h-auto min-h-[2.5rem] w-full flex-wrap justify-start gap-2'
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
                    <button
                      type='button'
                      onClick={(e) => removeItem(id, e)}
                      onPointerDown={(e) => e.stopPropagation()}
                      className='ml-1 text-blue-600 hover:text-blue-800'
                    >
                      <X className='h-3 w-3' />
                    </button>
                  </span>
                )
              })
            ) : (
              <span className='text-muted-foreground/70'>Select {placeholder ? placeholder: label}</span>
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent className='w-[var(--radix-popover-trigger-width)] p-0'>
          <Command>
            <CommandGroup>
              {options.map((opt) => {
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
                      className='h-4 w-4'
                    />
                    <span>{opt.name}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>
      {error && <p className='text-sm text-red-500'>{error}</p>}
    </div>
  )
}

export default MultiSelect;