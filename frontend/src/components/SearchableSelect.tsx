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

type SearchableSelectProps = {
  tagsData: any
  mode?: string
}
export function SearchableSelect({ tagsData, mode }: SearchableSelectProps) {
  const [typedValue, seTypedValue] = useState("")
  const [open, setOpen] = useState(false)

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
        <Button variant="outline" className="justify-start min-w-[375px] bg-white">
          {selectedTags.length > 0 ? selectedTags.map((tag: any) => tag.name).join(", ") : "Create or Search tags"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-0 min-w-[375px] w-auto" onWheel={(e) => e.stopPropagation()}>
        <Command>
          <CommandInput
            placeholder="Search tags..."
            value={typedValue}
            onChangeCapture={(e) => seTypedValue((e.target as HTMLInputElement).value)}
          />
          <CommandList>
            <CommandEmpty>
              {mode === 'remove' ?
                <p className="text-center text-muted-foreground">
                  No match found.
                </p> :
                (<>
                  <p className="text-center text-muted-foreground">Add new tag</p>
                  <Button variant={"link"} onClick={createTagFunctionality}>{typedValue}</Button>
                </>)
              }
            </CommandEmpty>

            {tagsData.map((opt: { id: number, name: string }) => (
              <CommandItem
                key={opt.id}
                value={opt.name}
                onSelect={() => {
                  // toggle tag selection for multi-select
                  toggleTag(opt)
                  // clear the input to make it easier to pick next tags
                  seTypedValue("")
                  // keep the popover open to allow selecting multiple tags quickly
                  setOpen(true)
                }}
              >
                <div className="flex items-center justify-between w-full cursor-pointer">
                  <span>{opt.name}</span>
                  {/* show a simple selection indicator — you can style this as needed */}
                  {isSelected(opt) && <span className="text-gray-400 text-md font-medium">✓</span>}
                </div>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
