import { useState } from "react"
import {
    Popover,
    PopoverTrigger,
    PopoverContent,
} from "@/components/ui/popover"
import {
    Command,
    CommandInput,
    CommandItem,
    CommandList,
    CommandEmpty,
} from "@/components/ui/command"
import { Check, X } from "lucide-react"

interface ContactItem {
    id: string
    email: string
    profile?: string
}

interface ContactMultiSelectProps {
    options: ContactItem[]
    selected: ContactItem[]
    onChange: (items: ContactItem[]) => void
}

export function ContactMultiSelect({
    options,
    selected,
    onChange,
}: ContactMultiSelectProps) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState("")

    const selectedIds = selected.map((s) => s.id)

    const isValidEmail = (val: string) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)
    }

    const handleSelect = (item: ContactItem) => {
        if (!selectedIds.includes(item.id)) {
            onChange([...selected, item])
        }
        setOpen(false)
    }

    const removeTag = (id: string) => {
        onChange(selected.filter((v) => v.id !== id))
    }

    const handleCreateTag = () => {
        if (!search.trim() || !isValidEmail(search)) return

        const newItem: ContactItem = {
            id: search.toLowerCase() + "-" + Date.now(),
            email: search,
        }

        onChange([...selected, newItem])
        setSearch("")
        setOpen(false)
    }

    const filteredOptions = options.filter((o) =>
        o.email.toLowerCase().includes(search.toLowerCase())
    )

    return (
        <div className="w-full">
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <div className="h-10 w-full border rounded-md px-3 flex items-center justify-between cursor-pointer">
                        <span className="text-muted-foreground">
                            {selected.length ? `${selected.length} selected` : "Select contacts..."}
                        </span>
                    </div>
                </PopoverTrigger>

                <PopoverContent className="p-0 w-[300px]">
                    <Command shouldFilter={false}>
                        <CommandInput
                            placeholder="Search or type email..."
                            value={search}
                            onValueChange={setSearch}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault()
                                    handleCreateTag()
                                }
                            }}
                        />

                        <CommandList>
                            {/* === No match section === */}
                            {filteredOptions.length === 0 && (
                                <CommandEmpty className="py-2">
                                    {search && !isValidEmail(search) ? (
                                        <div className="px-3 py-2 text-red-500 text-sm">
                                            Invalid email: <strong>{search}</strong>
                                        </div>
                                    ) : (
                                        <div className="px-3 py-2 text-sm">
                                            Press Enter to add: <strong>{search}</strong>
                                        </div>
                                    )}
                                </CommandEmpty>
                            )}

                            {filteredOptions.map((item) => (
                                <CommandItem
                                    key={item.id}
                                    onSelect={() => handleSelect(item)}
                                    className="cursor-pointer"
                                >
                                    <img
                                        src={item.profile}
                                        className="w-5 h-5 rounded-full mr-2"
                                    />
                                    {item.email}

                                    {selectedIds.includes(item.id) && (
                                        <Check className="ml-auto w-4 h-4" />
                                    )}
                                </CommandItem>
                            ))}
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>

            {/* === Tags === */}
            {selected.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                    {selected.map((c) => (
                        <div
                            key={c.id}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-md text-xs"
                        >
                            <img
                                src={c.profile}
                                className="w-4 h-4 rounded-full object-cover"
                            />
                            {c.email}

                            <button
                                type="button"
                                onClick={() => removeTag(c.id)}
                                className="hover:bg-gray-200 rounded p-0.5"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

