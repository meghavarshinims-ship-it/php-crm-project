
'use client'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { useEffect, useState } from 'react'
// import { FaChevronDown } from 'react-icons/fa'
import clearSvg from '@/assets/clearFilter.svg'
import { ChangeStatusDialog } from '../dialogs/ChangeStatusDialog'
import { useContactStore } from '@/stores/contactStore'
// import { toast } from '@/lib/toast-utils'
import { ChevronDown, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'

interface Option {
  label: string
  value: string | number
}

interface MultiSelectDropdownProps {
  options: Option[]
  label: string
  placeholder?: string
  widthClass?: string
  selectedRows?: boolean
  filterKey?: string
  clearAllFiltersObj?: {
    clearAllFilters: undefined | boolean
    setClearAllFilters: React.Dispatch<React.SetStateAction<undefined | boolean>>
  }
  setSelectedRows?: (rows: Record<number, boolean>) => void
}

export function MultiSelectDropdown({
  options,
  label,
  placeholder = 'All',
  widthClass,
  selectedRows,
  clearAllFiltersObj,
  setSelectedRows,
  filterKey
}: MultiSelectDropdownProps) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState<string[]>(() => {
    const store = useContactStore.getState()
    const activeKey = filterKey || label
    if (store.selectedFilters?.label === activeKey) {
      return store.selectedFilters?.value || []
    }
    return []
  });
  const [search, setSearch] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const clearAll = clearAllFiltersObj?.clearAllFilters;
  const setClearAll = clearAllFiltersObj?.setClearAllFilters;
  const selectedFilters = useContactStore((state) => state.selectedFilters)
  const setSelectedFilters = useContactStore((state) => state.setSelectedFilters)
  const setSelectedStatus = useContactStore((state) => state.setSelectedStatus)

  //   useEffect(() => {
  //   if (clearAllFiltersObj?.clearAllFilters) {
  //     setSelected([]);
  //     clearAllFiltersObj.setClearAllFilters(undefined);
  //   }
  //   if (selected.length > 0) {
  //     getRecords(label || '', selected.join(','));
  //   }
  // }, [clearAllFiltersObj, selected, label]);

  useEffect(() => {
    if (clearAll === true) {
      setSelected([]);
      setClearAll?.(undefined);
      setSelectedFilters(null);
      setSelectedStatus(null);
      // toast.success(`Cleared filters for "${label}"`, { duration: 3000 });
      // toast.success(`Cleared filters`, { duration: 3000 });
      return;
    }
    // if (selected && selected.length > 0) {
    //   setSelectedFilters({ 'label': label || '', 'value': selected })
    //   toast.success(`Filtered by ${label}: ${selected.join(', ')}`);
    // }
    const activeKey = filterKey || label;

    // Check if what we have in store is already what we have locally
    // This prevents triggering effects in ContactTable on every mount
    const isSameAsStore = selectedFilters?.label === activeKey &&
      JSON.stringify(selectedFilters?.value) === JSON.stringify(selected);

    // // Sync from store to local state if changed externally
    // if (selectedFilters?.label === activeKey && !isSameAsStore) {
    //   setSelected(selectedFilters.value || []);
    // }

    if (!selectedRows && selected.length > 0 && !isSameAsStore) {
      setSelectedFilters({ label: activeKey || '', value: selected })
      // toast.success(`Filtered by ${label}: ${selected.join(', ')}`, { duration: 3000 });
    }
    // Only clear if THIS dropdown was the one holding the filters and it's actually empty now
    if (selected.length === 0 && selectedFilters?.label === activeKey && !isSameAsStore) {
      setSelectedFilters(null);
    }
  }, [clearAll, selected, label, filterKey, selectedFilters])


  let generalToggle: ((value: string) => void) | null = null;

  if (!selectedRows) {
    generalToggle = (value: string) => {
      setSelected((prev) =>
        prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
      )
    }
  } else {
    generalToggle = (value: string) => {
      setSelected((prev) => (prev.includes(value) ? [] : [value]))
      setOpenDialog(true)
    }
  }

  const clearSelected = (event: React.MouseEvent) => {
    event.stopPropagation()
    setSelected([])
    // toast.success(`Cleared filters for "${label}"`);
  }

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  )

  const display =
    selected.length === 0
      ? placeholder
      : selected.length === 1
        ? options.find((o) => String(o.value) === selected[0])?.label
        : t("form.multiSelect.selected", { count: selected.length })
  const disableBtn = selectedRows !== undefined && !selectedRows
  const hideInput = selectedRows !== undefined && selectedRows
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={`${widthClass ?? 'w-[160px]'} justify-between border-[1.5px] border-gray-300 bg-white`}
          style={{ borderRadius: '5px' }}
          disabled={disableBtn}
        >
          <span className="truncate text-muted-foreground">{label ? `${label} | ` : ''}<span className='font-semibold text-black'>{display}</span></span>
          <ChevronDown className="ml-2 h-3 w-3 opacity-100" />
          {selected.length > 0 && <img src={clearSvg} alt="" className='h-4 w-4 opacity-60' onClick={clearSelected} />}
        </Button>
      </PopoverTrigger>
      {/* <PopoverContent className={`${widthClass} p-3 space-y-2`}>
        <h4 className="text-sm font-medium">{label}</h4>
        {!hideInput &&
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-auto"
            />
          </div>}
        <div className="max-h-[150px] overflow-y-auto space-y-1">
          {filtered.map((opt) => (
            <div
              key={opt.value}
              className="flex items-center gap-2 p-1 hover:bg-muted/30 rounded cursor-pointer"
              onClick={() => generalToggle(String(opt.value))}
            >
              <Checkbox checked={selected.includes(String(opt.value))} className='data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]' />
              <span className="text-sm">{opt.label}</span>
            </div>
          ))}
        </div>
      </PopoverContent> */}
      <PopoverContent className={`${widthClass} p-3 space-y-2`} align='start'>
        <h4 className="text-sm font-medium">{label}</h4>

        {!hideInput && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
            <Input
              type="text"
              placeholder={t("common.search")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 border border-gray-300 rounded-md w-auto h-[36px]"
            />
          </div>
        )}

        <div className="max-h-[150px] overflow-y-auto space-y-1">
          {filtered.length > 0 ? (
            filtered.map((opt) => (
              <div
                key={opt.value}
                className="flex items-center gap-2 p-1 hover:bg-muted/30 rounded cursor-pointer"
                onClick={() => generalToggle(String(opt.value))}
              >
                <Checkbox
                  checked={selected.includes(String(opt.value))}
                  className="data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                />
                <span className="text-sm">{opt.label}</span>
              </div>
            ))
          ) : (
            <div className="text-sm text-gray-500 px-2 py-1">{t("common.no_results_found")}</div>
          )}
        </div>
      </PopoverContent>

      <ChangeStatusDialog openDialog={openDialog} setOpenDialog={setOpenDialog} selected={selected} setSelected={setSelected} setSelectedRows={setSelectedRows} />
    </Popover>
  )
}
