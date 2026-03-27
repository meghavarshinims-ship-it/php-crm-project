import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
  CommandEmpty,
} from "@/components/ui/command"
import { useEffect, useState } from "react"
import { useContactStore } from "@/stores/contactStore"
// import { Checkbox } from "./ui/checkbox"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next";
// import { ChevronsUpDown } from "lucide-react"


type SearchableSelectProps = {
  tagsData: any
  mode?: string
}
export function SearchableSelect({ tagsData, mode }: SearchableSelectProps) {
  const [typedValue, seTypedValue] = useState("")
  const [open, setOpen] = useState(false)
  const { t } = useTranslation();

  const setTag = useContactStore((state) => state.setTag)
  const setSelectedTags = useContactStore((state) => state.setSelectedTags)
  const selectedTags = useContactStore((state) => state.selectedTags)

  const createTagFunctionality = async () => {
    // keep original behaviour — don't change how tags are created elsewhere
    setTag({ name: typedValue })
  }

  // helper: check if a tag is already selected
  const isSelected = (t: { id: number; name: string }) =>
    selectedTags.some((st: any) => st.id === t.id)

  // toggle a tag in multi-select
  const toggleTag = (t: { id: number; name: string }) => {
    if (isSelected(t)) {
      setSelectedTags(selectedTags.filter((st: any) => st.id !== t.id))
    } else {
      setSelectedTags([...selectedTags, { id: t.id, name: t.name }])
    }
  }

  // when typed value matches an existing tag name, add it to selection (if not already)
  useEffect(() => {
    if (!typedValue) return
    const tag = tagsData.find((tag: any) => tag.name === typedValue)
    if (tag && tag.name === typedValue) {
      // append if not already selected
      const already = selectedTags.some((st: any) => st.id === tag.id)
      if (!already) {
        setSelectedTags([...selectedTags, { id: tag.id, name: tag.name }])
      }
      seTypedValue("")
      // keep popover open so user can select more tags
      setOpen(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagsData])

  return (
    <Popover open={open} onOpenChange={setOpen} >
      <PopoverTrigger asChild>
        <Button variant="outline" className="justify-between w-full bg-white sm:min-w-[calc(100%-100px)] px-3 overflow-hidden">
          <span className="truncate flex-1 text-left">
            {selectedTags.length > 0
              ? selectedTags.map((tag: any) => tag.name).join(", ")
              : t("contact.create_or_search_tags")}
          </span>
          {selectedTags.length > 0 && (
            <span className="shrink-0 text-xs text-muted-foreground ml-1 hidden">
              ({selectedTags.length})
            </span>
          )}
          <ChevronDown className='ml-2 size-4 opacity-100 text-black shrink-0' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-0 min-w-[375px] w-auto" onWheel={(e) => e.stopPropagation()}>
        <Command>
          <CommandInput
            placeholder={t("contact.search_tags")}
            value={typedValue}
            onChangeCapture={(e) => seTypedValue((e.target as HTMLInputElement).value)}
          />
          <CommandList>
            <CommandEmpty>
              {mode === 'remove' ?
                <p className="text-center text-muted-foreground">
                  {t("contact.no_match_found")}
                </p> :
                (<>
                  <p className="text-center text-muted-foreground">{t("contact.header_add_contact")}</p>
                  <Button variant={"link"} onClick={createTagFunctionality}>{typedValue}</Button>
                </>)
              }
            </CommandEmpty>

            {tagsData.map((opt: { id: number, name: string }) => (
              <CommandItem
                key={opt.id}
                value={opt.name}
                onSelect={() => {
                  toggleTag(opt)
                  seTypedValue("")
                  setOpen(true)
                }}
              >
                <div className="flex items-center w-full cursor-pointer gap-2">
                  <div
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleTag(opt)
                    }}
                    className="flex items-center w-full cursor-pointer gap-2"
                  >
                    <div
                      className={cn(
                        "flex h-4 w-4 min-w-4 items-center justify-center rounded border border-[var(--crm-btn-color)] text-[var(--crm-btn-color)] bg-white"
                      )}
                    >
                      {isSelected(opt) && (
                        <Check className="scale-110 bg-white rounded border-[1.5px] border-[var(--crm-btn-color)] shadow-none text-[var(--crm-btn-color)]" />
                      )}
                    </div>

                    <span>{opt.name}</span>
                  </div>
                  {/* <Checkbox
                    checked={isSelected(opt)}
                    onCheckedChange={() => toggleTag(opt)}
                    className="pointer-events-auto"
                  /> */}
                  {/* <span>{opt.name}</span> */}
                </div>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
