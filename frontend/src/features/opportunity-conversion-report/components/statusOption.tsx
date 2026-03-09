import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { ChevronDown } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"

export function MultiSelectStatus({
  value = [],
  onChange,
  // placeholder = "Select Status",
  className,
}: {
  value: string[]
  onChange: (val: string[]) => void
  // placeholder?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const { t } = useTranslation();

  // Define STATUS_OPTIONS inside the component using useMemo
  const STATUS_OPTIONS = useMemo(() => [
    { label: t("report.Converted"), value: "Converted" },
    { label: t("report.Not Converted"), value: "Not Converted" },
  ], [t])

  // Filter search
  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return STATUS_OPTIONS
    return STATUS_OPTIONS.filter((o) =>
      o.label.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [searchTerm, STATUS_OPTIONS])

  const allSelected = value.length === STATUS_OPTIONS.length

  const toggleValue = (val: string) => {
    if (value.includes(val)) {
      onChange(value.filter((v) => v !== val))
    } else {
      onChange([...value, val])
    }
  }

  const handleSelectAll = () => {
    if (allSelected) onChange([])
    else onChange(STATUS_OPTIONS.map((o) => o.value))
  }

  const selectedLabels = allSelected
    ? t("report.all")
    : STATUS_OPTIONS
      .filter((o) => value.includes(o.value))
      .map((o) => o.label)   // label already has t()
      .join(", ");

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-[180px] justify-between text-left h-[36px] bg-white border-gray-300 font-normal text-sm text-[#62748e] max-sm:w-full",
              className
            )}
          >
            <span className="truncate">
              {selectedLabels || t("report.placeholder_select_status")}
            </span>
            <ChevronDown className={`w-4 h-4 ml-2 transition-transform duration-200 opacity-100 text-black ${open ? "rotate-180" : "rotate-0"}`} />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-[220px] p-2" align="start">
          {/* Search box */}
          <Input
            placeholder={t("common.search")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="mb-2 h-[35px] text-sm shadow-none"
          />

          {/* Select All */}
          <div
            className="flex items-center gap-2 px-2 py-1 mb-1 hover:bg-gray-50 rounded cursor-pointer"
            onClick={handleSelectAll}
          >
            <Checkbox checked={allSelected} />
            <span className="text-sm font-medium text-blue-600">
              {allSelected ? t("report.clear_all") : t("report.select_all")}
            </span>
          </div>

          {/* Options list */}
          <div className="max-h-40 overflow-y-auto space-y-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <div
                  key={option.value}
                  className="flex items-center gap-2 px-2 py-1 hover:bg-gray-50 rounded cursor-pointer"
                  onClick={() => toggleValue(option.value)}
                >
                  <Checkbox checked={value.includes(option.value)} />
                  <span className="text-sm">{option.label}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-3">No status found</p>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}