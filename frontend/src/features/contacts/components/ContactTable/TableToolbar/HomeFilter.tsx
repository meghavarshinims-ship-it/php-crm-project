import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import {
  Command,
  CommandInput,
  CommandList,
  CommandItem,
} from '@/components/ui/command'
import { Checkbox } from '@/components/ui/checkbox'


function MultiSelect() {
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [isOpen, setIsOpen] = useState(false)

  const options: string[] = [
    'Unsold',
    'Hold Model',
    'Hold Sign',
    'Contract',
    'Construction Hold',
    'Sold',
    'Closed Model',
    'Stone Creek',
    'Available',
  ]

  const allSelected = selectedItems.length === options.length

  const toggleSelection = (option: string) => {
    setSelectedItems((prev) =>
      prev.includes(option)
        ? prev.filter((item) => item !== option)
        : [...prev, option],
    )
  }

  const handleToggleAll = () => {
    setSelectedItems(allSelected ? [] : [...options])
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          size="icon"
          className={isOpen ? 'bg-white filterboxShadow' : ''}
          disabled={true}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10.7918 1.75H9.33343C9.17235 1.75 9.04176 1.88058 9.04176 2.04167V2.07603L11.0834 3.70936V2.04167C11.0834 1.88058 10.9528 1.75 10.7918 1.75Z" fill="#030712"/>
          <path fillRule="evenodd" clipRule="evenodd" d="M6.27093 5.54167C6.27093 5.13896 6.59739 4.8125 7.0001 4.8125C7.4028 4.8125 7.72926 5.13896 7.72926 5.54167C7.72926 5.94437 7.4028 6.27083 7.0001 6.27083C6.59739 6.27083 6.27093 5.94437 6.27093 5.54167Z" fill="#1C274C"/>
          <path fillRule="evenodd" clipRule="evenodd" d="M12.1043 6.39361L12.5601 6.7583C12.7488 6.90924 13.0241 6.87865 13.1751 6.68997C13.326 6.50129 13.2954 6.22598 13.1067 6.07504L8.36662 2.28294C7.5677 1.64381 6.43249 1.64381 5.63358 2.28294L0.89346 6.07504C0.704783 6.22598 0.674192 6.50129 0.825134 6.68997C0.976076 6.87865 1.25139 6.90924 1.44007 6.7583L1.89593 6.39361V12.3958H1.16676C0.92514 12.3958 0.729264 12.5917 0.729264 12.8333C0.729264 13.075 0.92514 13.2708 1.16676 13.2708H12.8334C13.0751 13.2708 13.2709 13.075 13.2709 12.8333C13.2709 12.5917 13.0751 12.3958 12.8334 12.3958H12.1043V6.39361ZM5.39593 5.54167C5.39593 4.65571 6.11414 3.9375 7.0001 3.9375C7.88605 3.9375 8.60426 4.65571 8.60426 5.54167C8.60426 6.42762 7.88605 7.14583 7.0001 7.14583C6.11414 7.14583 5.39593 6.42762 5.39593 5.54167ZM7.0289 7.72917C7.41673 7.72914 7.7509 7.72913 8.01851 7.7651C8.30529 7.80366 8.5802 7.89061 8.80317 8.11359C9.02615 8.33657 9.1131 8.61147 9.15166 8.89826C9.18539 9.14913 9.18748 9.45851 9.18759 9.81577C9.1876 9.83959 9.1876 9.86363 9.1876 9.88787L9.1876 12.3958H8.3126V9.91667C8.3126 9.49182 8.31167 9.2172 8.28446 9.01485C8.25895 8.82509 8.21776 8.76561 8.18446 8.73231C8.15115 8.699 8.09168 8.65781 7.90191 8.6323C7.69957 8.6051 7.42494 8.60417 7.0001 8.60417C6.57525 8.60417 6.30063 8.6051 6.09828 8.6323C5.90852 8.65781 5.84904 8.699 5.81574 8.73231C5.78243 8.76561 5.74124 8.82509 5.71573 9.01485C5.68853 9.2172 5.6876 9.49182 5.6876 9.91667V12.3958H4.8126L4.8126 9.88787C4.81257 9.50003 4.81256 9.16586 4.84853 8.89826C4.88709 8.61147 4.97404 8.33657 5.19702 8.11359C5.42 7.89061 5.6949 7.80366 5.98169 7.7651C6.24929 7.72913 6.58346 7.72914 6.9713 7.72917H7.0289Z" fill="#030712"/>
          <path fillRule="evenodd" clipRule="evenodd" d="M6.27093 5.54167C6.27093 5.13896 6.59739 4.8125 7.0001 4.8125C7.4028 4.8125 7.72926 5.13896 7.72926 5.54167C7.72926 5.94437 7.4028 6.27083 7.0001 6.27083C6.59739 6.27083 6.27093 5.94437 6.27093 5.54167Z" fill="#030712"/>
          </svg>

        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-64 p-0 mr-3">
        <Command>
          <div className="p-3 pb-0 font-medium text-sm">
            Filter by Home Status
          </div>
          <CommandInput placeholder="Search status..." className="my-2" />
          <CommandList className="max-h-64 overflow-y-auto tickColorWhite">
            <CommandItem
              onSelect={handleToggleAll}
              className="flex items-center gap-2 cursor-pointer font-medium"
            >
              <Checkbox checked={allSelected} className="w-4 h-4 [&>svg]:text-white" />
              <span className="text-sm">
                {allSelected ? 'Unselect All' : 'Select All'}
              </span>
            </CommandItem>

            {options.map((option) => (
              <CommandItem
                key={option}
                onSelect={() => toggleSelection(option)}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Checkbox
                  checked={selectedItems.includes(option)}
                  className="w-4 h-4 [&>svg]:text-white"
                />
                <span className="text-sm">{option}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export default MultiSelect
