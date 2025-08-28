import { useState } from "react"
import { ListFilter, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function FiltersPanel({ type }: any) {
    const [isOpen, setIsOpen] = useState(false)

    const filterFields = [
        "Owner",
        "Followers",
        "Status",
        "Opportunity Source",
        "Campaign Type",
        "Last Stage Change Date",
        "Last Status Change Date",
        "Opportunity Value",
        "Created On",
        "Updated On",
        "Opportunity Won On",
        "Opportunity Lost On",
    ]

    return (
        <>
            {/* Toggle Button */}
            <Button variant="outline" size="icon" className={`hover:bg-gray-400 hover:shadow ${type === "grid" ? "w-auto" : ""} px-4 border-black border-1`} onClick={() => setIsOpen(true)}>
                <ListFilter className="w-[24px] h-[24px] text-muted-foreground" />
                {type === "grid" && <span>Filters</span>}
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
                    <h2 className="text-lg font-semibold">Filters</h2>
                    <button onClick={() => setIsOpen(false)}>
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Scrollable Content */}
                <div className="p-4 space-y-4 overflow-y-auto max-h-[calc(100vh-80px)] pb-20">
                    {filterFields.map((label) => (
                        <div key={label} className="space-y-1">
                            <label className="text-sm font-medium">{label}</label>
                            <Select>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder={`Select ${label}`} />
                                </SelectTrigger>
                                <SelectContent className="z-[200]" position="popper" side="bottom" align="start">
                                    <SelectItem value="option1">Option 1</SelectItem>
                                    <SelectItem value="option2">Option 2</SelectItem>
                                    <SelectItem value="option3">Option 3</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    ))}
                </div>

                {/* Footer (optional - if you want Apply/Reset buttons) */}

                <div className="absolute bottom-0 w-full max-w-md bg-white border-t p-4 flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Reset</Button>
                    <Button onClick={() => setIsOpen(false)}>Apply</Button>
                </div>

            </div>
        </>
    )
}
