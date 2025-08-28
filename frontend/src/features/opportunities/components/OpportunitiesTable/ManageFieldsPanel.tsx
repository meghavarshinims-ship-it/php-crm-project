import { useState } from "react"
import { X, GripVertical, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import {
    DndContext,
    closestCenter,
    PointerSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core"
import {
    arrayMove,
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

// Sortable Item Component
function SortableField({ id, checked, onToggle }: { id: string; checked: boolean; onToggle: () => void }) {
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id })
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    }

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className="flex items-center gap-3 border rounded px-3 py-2 bg-white cursor-grab"
        >
            <GripVertical className="h-4 w-4 text-gray-400" />
            <Checkbox checked={checked} onCheckedChange={onToggle} />
            <span className="text-sm">{id}</span>
        </div>
    )
}

export function ManageFieldsPanel({ type }: any) {
    const [isOpen, setIsOpen] = useState(false)
    const [selectedFields, setSelectedFields] = useState<string[]>([
        "Opportunity Name",
        "Contact",
        "Stage",
        "Opportunity Value",
        "Status",
        "Opportunity Owner",
        "Tags",
        "Created On (+04)",
        "Updated On (+04)",
    ])

    const toggleField = (field: string) => {
        setSelectedFields((prev) =>
            prev.includes(field)
                ? prev.filter((f) => f !== field)
                : [...prev, field]
        )
    }

    const addFields = {
        "Other Details": [
            "Last Status Change Date (+04)",
            "Last Stage Change Date (+04)",
            "Days Since Last Stage Change Date (+04)",
            "Days Since Last Status Change Date (+04)",
            "Days Since Last Update (+04)",
        ],
        "Primary Contact Details": [
            "Business Name",
            "Next Task Due Date (+04)",
            "Days Till Next Task Due Date (+04)",
        ],
    }

    // DnD Setup
    const sensors = useSensors(useSensor(PointerSensor))

    const handleDragEnd = (event: any) => {
        const { active, over } = event
        if (over && active.id !== over.id) {
            setSelectedFields((prev) => {
                const oldIndex = prev.indexOf(active.id)
                const newIndex = prev.indexOf(over.id)
                return arrayMove(prev, oldIndex, newIndex)
            })
        }
    }

    return (
        <>
            {/* Toggle Button */}
            <Button variant="outline" size="icon" className={`hover:bg-gray-400 hover:shadow ${type === "grid" ? "w-auto" : ""} px-4 border-black border-1`} onClick={() => setIsOpen(true)}>
                <Settings className="w-[24px] h-[24px] text-muted-foreground" />
                {type === "grid" ? "Manage Fields" : ""}
            </Button>

            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/40 z-[90]"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Side Panel */}
            <div
                className={`fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-xl transform transition-transform duration-300 z-[100] 
        ${isOpen ? "translate-x-0" : "translate-x-full"}`}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b">
                    <h2 className="text-lg font-semibold">Manage Fields</h2>
                    <button onClick={() => setIsOpen(false)}>
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Search */}
                <div className="p-4 border-b">
                    <Input placeholder="Search" className="w-full" />
                </div>

                {/* Scrollable Content */}
                <div className="p-4 space-y-6 overflow-y-auto max-h-[calc(100vh-120px)] pb-32">
                    {/* Fields in Table */}
                    <div>
                        <h3 className="text-md font-semibold mb-3 pb-3 border-b">Fields in Table</h3>
                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleDragEnd}
                        >
                            <SortableContext
                                items={selectedFields}
                                strategy={verticalListSortingStrategy}
                            >
                                <div className="space-y-3">
                                    {selectedFields.map((field) => (
                                        <SortableField
                                            key={field}
                                            id={field}
                                            checked={true}
                                            onToggle={() => toggleField(field)}
                                        />
                                    ))}
                                </div>
                            </SortableContext>
                        </DndContext>
                    </div>

                    {/* Add Fields */}
                    <div>
                        <h3 className="text-md font-semibold mb-3 pb-3 border-b">Add Fields</h3>
                        {Object.entries(addFields).map(([section, fields]) => (
                            <div key={section} className="mb-4">
                                <p className="text-xs font-medium text-gray-500 mb-2">
                                    {section}
                                </p>
                                <div className="space-y-2">
                                    {fields.map((field) => (
                                        <label
                                            key={field}
                                            className="flex items-center gap-3 text-sm"
                                        >
                                            <Checkbox
                                                checked={selectedFields.includes(field)}
                                                onCheckedChange={() => toggleField(field)}
                                            />
                                            {field}
                                        </label>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Footer */}
                <div className="absolute bottom-0 w-full max-w-md bg-white border-t p-4 flex justify-end items-center gap-2">
                    <Button variant="outline" onClick={() => setIsOpen(false)} className="px-8 py-6">
                        Cancel
                    </Button>
                    <Button onClick={() => setIsOpen(false)} className="px-8 py-6">Apply</Button>
                </div>
            </div>
        </>
    )
}
