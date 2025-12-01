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
  // const [selected, setSelected] = useState("")
  const [typedValue, seTypedValue] = useState("")
  const [open, setOpen] = useState(false)

  const setTag = useContactStore((state) => state.setTag)
  const setSelectedTags = useContactStore((state) => state.setSelectedTags)
  const selectedTags = useContactStore((state) => state.selectedTags)

  const createTagFunctionality = async () => {
    setTag({ name: typedValue })
  }

  useEffect(() => {
    const tag = tagsData.find((tag: any) => tag.name === typedValue)
    if (tag && tag.name === typedValue) {
      setSelectedTags([{ id: tag.id, name: tag.name }])
      seTypedValue("")
      setOpen(false)
    }
  }, [tagsData])
  return (
    <Popover open={open} onOpenChange={setOpen} >
      <PopoverTrigger asChild>
        <Button variant="outline" className="justify-start min-w-[375px] bg-white">
          {selectedTags.length > 0 ? selectedTags.map((tag) => tag.name).join(", ") : "Create or Search tags"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-0 min-w-[375px] w-auto" onWheel={(e)=>e.stopPropagation()}>
        <Command>
          <CommandInput placeholder="Search tags..." value={typedValue} onChangeCapture={(e) => seTypedValue((e.target as HTMLInputElement).value)} />
          <CommandList>
            <CommandEmpty>
              {mode === 'remove' ?
                <p className="text-center text-muted-foreground">
                  No match found.
                </p> :
                (<><p className="text-center text-muted-foreground">Add new tag</p>
                  <Button variant={"link"} onClick={createTagFunctionality}>{typedValue}</Button></>)
              }
            </CommandEmpty>
            {tagsData.map((opt: { id: number, name: string }) => (
              <CommandItem
                key={opt.id}
                value={opt.name}
                onSelect={(val) => {
                  // setSelected(val)
                  setSelectedTags([{ id: opt.id, name: opt.name }])
                  seTypedValue(val)
                  setOpen(false)
                }}
              >
                {opt.name}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
