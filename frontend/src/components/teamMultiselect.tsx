import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { ChevronDown } from "lucide-react"
import { useDebounce } from "@/features/media-storage/hooks/useDebounce"
import { useQuery } from "@tanstack/react-query"
import { getTeamMemberById, listTeamMembers } from "@/features/calendar/api/list-team-members"
import { cn } from "@/lib/utils"
import i18n from "@/i18n"
import { useTranslation } from "react-i18next";


type Props = {
  value: number[]
  onValueChange: (val: number[]) => void
  errorMessage?: string
  label?: string | React.ReactNode
  required?: boolean
  hideLabel?: boolean
  placeholder?: string
  className?: string
}

const useListTeamMembers = (params: any) => {
  return useQuery({
    queryKey: ["team-members", params],
    queryFn: async () => listTeamMembers(params,i18n.language),
  })
}

export const TeamMemberMultiSelect = ({
  value = [],
  onValueChange,
  errorMessage,
  placeholder = "Select...",
  className,
}: Props) => {
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [cachedMembers, setCachedMembers] = useState<Map<string, { label: string; value: string }>>(new Map())
  const debouncedSearchTerm = useDebounce(searchTerm, 500)

  const { data: teamMembersResponse } = useListTeamMembers({
    page: 1,
    limit: 20,
    q: debouncedSearchTerm,
  })

  const searchOptions = useMemo(
    () =>
      teamMembersResponse?.data?.map((el) => ({
        label: `${el.first_name ?? "Unknown"} ${el.last_name ?? ""}`,
        value: el.id?.toString(),
      })) ?? [],
    [teamMembersResponse]
  )

  // Fetch missing selected members
  useEffect(() => {
    const missing = value.filter((val) => !searchOptions.some((o) => o.value === val.toString()) && !cachedMembers.has(val.toString()))
    if (missing.length === 0) return

    Promise.all(
      missing.map((val) =>
        getTeamMemberById(val.toString())
          .then((res) => ({ label: `${res?.data?.first_name ?? "Unknown"} ${res?.data?.last_name ?? ""}`, value: val.toString() }))
          .catch(() => null)
      )
    ).then((fetched) => {
      setCachedMembers((prev) => {
        const map = new Map(prev)
        fetched.forEach((m) => m && map.set(m.value, m))
        return map
      })
    })
  }, [value, searchOptions, cachedMembers])

  const mergedOptions = useMemo(() => {
    const missingSelected: { label: string; value: string }[] = []
    value.forEach((val) => {
      const strVal = val.toString()
      if (!searchOptions.some((o) => o.value === strVal)) {
        const cached = cachedMembers.get(strVal)
        if (cached) missingSelected.push(cached)
      }
    })
    return [...missingSelected, ...searchOptions]
  }, [value, cachedMembers, searchOptions])

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return mergedOptions
    return mergedOptions.filter((o) => o.label.toLowerCase().includes(searchTerm.toLowerCase()))
  }, [mergedOptions, searchTerm])

  const allSelected = value.length === mergedOptions.length && mergedOptions.length > 0

  const handleToggle = (id: string) => {
    const numId = Number(id)
    if (value.includes(numId)) onValueChange(value.filter((v) => v !== numId))
    else onValueChange([...value, numId])
  }

  const handleSelectAll = () => {
    if (allSelected) onValueChange([])
    else onValueChange(mergedOptions.map((m) => Number(m.value)))
  }

 const selectedItems = mergedOptions.filter(m =>
  value.includes(Number(m.value))
);
        const { t } = useTranslation();

const selectedLabels =
  allSelected
    ? t("report.all")
    : selectedItems.length >1
      ? `${selectedItems.slice(0,2).map(m => m.label).join(", ")}...`
      : selectedItems.map(m => m.label).join(", ");
        // const { t } = useTranslation();


  return (
    <div className="space-y-2">
      {/* {!hideLabel && (label || <Label>{`Team Members ${required ? "*" : ""}`}</Label>)} */}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-between text-left h-[36px] bg-white border-gray-300 font-normal text-sm text-[#62748e]",
              className
            )}
          >
            <span className="truncate">{selectedLabels || placeholder}</span>
            <ChevronDown className={`w-4 h-4 ml-2 transition-transform ${open ? "rotate-180" : "rotate-0"}`} />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-[240px] p-2" align="start">
          <Input
            placeholder={t("employee.search_employee")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="mb-2 h-[35px] text-sm shadow-none focus:outline-none focus:ring-0"
          />

          {mergedOptions.length > 0 && (
            <div
              className="flex items-center gap-2 px-2 py-1 mb-1 hover:bg-gray-50 rounded cursor-pointer"
              onClick={handleSelectAll}
            >
              <Checkbox checked={allSelected} />
              <span className="text-sm font-medium text-blue-600">{allSelected ? t("report.clear_all") :  t("report.select_all")}</span>
            </div>
          )}

          <div className="max-h-56 overflow-y-auto space-y-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((member) => (
                <div
                  key={member.value}
                  className="flex items-center gap-2 px-2 py-1 hover:bg-gray-50 rounded cursor-pointer"
                  onClick={() => handleToggle(member.value)}
                >
                  <Checkbox checked={value.includes(Number(member.value))} />
                  <span className="text-sm">{member.label}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 text-center py-3">No team members found</p>
            )}
          </div>
        </PopoverContent>
      </Popover>

      {errorMessage && <p className="text-destructive mt-1 text-sm">{errorMessage}</p>}
    </div>
  )
}
