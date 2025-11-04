import { useEffect, useState } from "react"
import { toast } from "sonner"
import { createSource } from "@/api/Opportunity"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Popover,
    PopoverTrigger,
    PopoverContent,
} from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { PlusCircle } from "lucide-react"

const formatSourceName = (sourceArray: any) => {
    return sourceArray.map((item: any) => ({
        id: item.id ?? item.source_id ?? item.value ?? item._id,
        name: item.name ?? item.source_name ?? item.label ?? "Unnamed Source",
    }));
};


export function SourceSelect({
    value = [],
    onChange,
    sources = [],
    onSourceAdd,
}: {
    value: number[]
    onChange: (val: number[]) => void
    sources: any[]
    onSourceAdd?: () => void
}) {
    const [open, setOpen] = useState(false)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [newSource, setNewSource] = useState("")
    const [error, setError] = useState("")
    const [localSources, setLocalSources] = useState<any[]>([])

    useEffect(() => {
        if (sources && sources.length > 0) {
            setLocalSources(formatSourceName(sources))
        } else {
            setLocalSources([])
        }
    }, [sources])

    const handleAddSource = async () => {
        if (!newSource.trim()) {
            setError("Source name is required")
            return
        }

        try {
            const response = await createSource({ name: newSource, status: "active" })
            const newItem = { id: response.id || newSource, name: response.name || newSource }
            const updated = [...localSources, newItem]
            setLocalSources(updated)
            onSourceAdd?.()
            toast.success("Source created successfully", { duration: 3000 })
            setNewSource("")
            setDialogOpen(false)
        } catch (error) {
            console.error(error)
        }
    }

    const handleToggle = (id: number) => {
        if (value.includes(id)) {
            onChange(value.filter((v) => v !== id))
        } else {
            onChange([...value, id])
        }
    }

    const handleClearAll = () => {
        onChange([])
    }

    const selectedLabels = localSources
        .filter((src) => value.includes(src.id))
        .map((src) => src.name)
        .join(", ")

    return (
        <div className="space-y-2">
            {/* <div className="flex items-center justify-between w-full">
                <Label>Source</Label>
                <PlusCircle
                    className="text-[var(--crm-btn-color)] h-5 w-5 cursor-pointer hover:text-[var(--crm-btnHover-color)]"
                    onClick={() => setDialogOpen(true)}
                />
            </div> */}

            {/* Multi-select Popover */}
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        className="w-full justify-between text-left h-[40px]"
                    >
                        <span className="truncate">
                            {selectedLabels || "Select Sources"}
                        </span>
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[260px] p-2" align="start">
                    {/* ✅ Clear All Button */}
                    {value.length > 0 && (
                        <div
                            onClick={handleClearAll}
                            className="text-xs text-blue-600 hover:underline cursor-pointer mb-2 px-2"
                        >
                            Clear All
                        </div>
                    )}

                    <div className="max-h-56 overflow-y-auto space-y-1">
                        {localSources.length > 0 ? (
                            localSources.map((src) => (
                                <div
                                    key={src.id}
                                    className="flex items-center gap-2 px-2 py-1 hover:bg-gray-50 rounded cursor-pointer"
                                    onClick={() => handleToggle(src.id)}
                                >
                                    <Checkbox checked={value.includes(src.id)} />
                                    <span className="text-sm">{src.name}</span>
                                </div>
                            ))
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-3">
                                No sources found
                            </p>
                        )}
                    </div>
                </PopoverContent>
            </Popover>

            {/* Dialog for adding new source */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Add New Source</DialogTitle>
                        <DialogDescription>Enter a new source name below</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Label htmlFor="newSource">Source Name</Label>
                        <Input
                            id="newSource"
                            placeholder="Enter new source"
                            value={newSource}
                            onChange={(e) => {
                                setNewSource(e.target.value)
                                setError("")
                            }}
                            className={
                                error
                                    ? "border-red-500 focus-visible:ring-red-500"
                                    : "focus-visible:border-blue-500 focus-visible:ring-blue-500"
                            }
                        />
                        {error && <p className="text-xs text-red-500">{error}</p>}
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline">Cancel</Button>
                        </DialogClose>
                        <Button
                            onClick={handleAddSource}
                            className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
                        >
                            Add
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
