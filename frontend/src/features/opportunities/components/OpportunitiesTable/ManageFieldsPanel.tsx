import { useState } from "react"
import { X, GripVertical, Settings } from "lucide-react"
// import {
//     DndContext,
//     closestCenter,
// } from "@dnd-kit/core"
// import {
//     arrayMove,
//     SortableContext,
//     useSortable,
//     verticalListSortingStrategy,
// } from "@dnd-kit/sortable"
// import { CSS } from "@dnd-kit/utilities"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { updateOpportunityTableReorder } from "@/api/Opportunity"
import { toast } from "sonner"
import { getOpportunitiesColumns } from "@/components/common-table/columns/opportunitiesColumns"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { Checkbox } from "@/components/ui/checkbox"

const defaultFields = [
    "Opportunity Name",
    "Contact",
    "Stage",
    "Opportunity Value",
    "Status",
    "Opportunity Owner",
    "Tags",
    "Created On (+04)",
    "Updated On (+04)",
];

// Field mapping for display names to API field names
const FIELD_MAPPING: any = {
    'Opportunity Name': 'opportunity_name',
    'Stage': 'stage',
    'Contact': 'contact',
    'Opportunity Value': 'opportunity_value',
    'Status': 'status',
    'Opportunity Owner': 'opportunity_owner',
    'Tags': 'tags',
    'Created On (+04)': 'created_on',
    'Updated On (+04)': 'updated_on',
    'Industry Type': 'industry_type',
    'Last Status Change Date (+04)': 'last_status_change_date',
    'Last Stage Change Date (+04)': 'last_stage_change_date',
    'Days Since Last Stage Change Date (+04)': 'days_since_last_stage_change_date',
    'Days Since Last Status Change Date (+04)': 'days_since_last_status_change_date',
    'Days Since Last Update (+04)': 'days_since_last_update',
    'Business Name': 'business_name'
}

// Reverse mapping for API field names to display names
const REVERSE_FIELD_MAPPING = Object.fromEntries(
    Object.entries(FIELD_MAPPING).map(([key, value]) => [value, key])
)

// Sortable Field Component
// function SortableField({
//     id,
//     checked,
//     onToggle,
// }: {
//     id: string
//     checked: boolean
//     onToggle: () => void
// }) {
//     const isFixed = id === "Opportunity Name"

//     const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
//         id,
//         disabled: isFixed,
//     })

//     const style = {
//         transform: CSS.Transform.toString(transform),
//         transition,
//     }

//     const bgColor = isFixed ? "bg-gray-100 text-muted-foreground" : "bg-white"

//     return (
//         <div
//             ref={setNodeRef}
//             style={style}
//             {...attributes}
//             {...(!isFixed ? listeners : {})}
//             className={`flex items-center gap-3 rounded px-3 py-2 ${isFixed ? "cursor-not-allowed" : "cursor-grab"
//                 } ${bgColor}`}
//         >
//             <GripVertical className="h-4 w-4 text-gray-400" />
//             <Checkbox
//                 checked={checked}
//                 onCheckedChange={onToggle}
//                 disabled={isFixed}
//                 className="w-4 h-4 border-gray-400 data-[state=checked]:bg-[#5D5BD4] data-[state=checked]:text-white"
//             />
//             <span className="text-sm">{id}</span>
//         </div>
//     )
// }

// function SortableList({
//     items,
//     onReorder,
//     selectedFields,
//     onToggle
// }: {
//     items: string[]
//     onReorder: (newOrder: string[]) => void
//     selectedFields: string[]
//     onToggle: (field: string) => void
// }) {
//     const handleDragEnd = (event: any) => {
//         const { active, over } = event
//         if (!over || active.id === over.id) return

//         const oldIndex = items.indexOf(active.id)
//         const newIndex = items.indexOf(over.id)

//         // Prevent moving "Opportunity Name"
//         if (items[oldIndex] === "Opportunity Name") return
//         if (newIndex === 0) return // prevent inserting above it

//         const newItems = arrayMove(items, oldIndex, newIndex)
//         onReorder(newItems)
//     }

//     return (
//         <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
//             <SortableContext items={items} strategy={verticalListSortingStrategy}>
//                 <div className="space-y-3">
//                     {items.map((id) => (
//                         <SortableField
//                             key={id}
//                             id={id}
//                             checked={selectedFields.includes(id)}
//                             onToggle={() => onToggle(id)}
//                         />
//                     ))}
//                 </div>
//             </SortableContext>
//         </DndContext>
//     )
// }
function SortableList({
    items,
    onReorder,
    selectedFields,
    onToggle,
}: {
    items: string[];
    onReorder: (newOrder: string[]) => void;
    selectedFields: string[];
    onToggle: (field: string) => void;
}) {
    const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
        setDraggingIndex(index);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", index.toString());
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>, index: number) => {
        e.preventDefault();
        if (draggingIndex === null || draggingIndex === index) return;

        // Prevent moving "Opportunity Name" (index 0)
        if (draggingIndex === 0 || index === 0) return;

        const newItems = [...items];
        const [moved] = newItems.splice(draggingIndex, 1);
        newItems.splice(index, 0, moved);

        setDraggingIndex(index);
        onReorder(newItems);
    };

    const handleDragEnd = () => {
        setDraggingIndex(null);
    };

    return (
        <div className="space-y-3">
            {items.map((field, index) => (
                <div
                    key={field}
                    draggable={index !== 0} // ❌ prevent dragging "Opportunity Name"
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`flex items-center gap-3 p-2 rounded-md  cursor-move transition-all duration-300 ease-in-out
            ${index === 0
                            ? "bg-gray-200 cursor-not-allowed"
                            : "bg-white hover:shadow-md"
                        }
            ${draggingIndex === index ? "opacity-50 scale-[0.98]" : ""}
          `}
                >
                    <GripVertical className="h-4 w-4 text-gray-400" />
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={selectedFields.includes(field)}
                            onChange={() => onToggle(field)}
                            className="w-4 h-4 accent-indigo-500"
                        />
                        <span className="text-sm font-medium">{field}</span>
                    </label>
                </div>
            ))}
        </div>
    );
}

export default SortableList;


export function ManageFieldsPanel({
    type,
    onFieldsUpdate,
    currentFieldsConfig = []
}: {
    type?: string
    onFieldsUpdate?: (config: any) => void
    currentFieldsConfig?: any[]
}) {
    const [isOpen, setIsOpen] = useState(false)
    const [searchTerm, setSearchTerm] = useState("")

    // Initialize selected fields from current config or use defaults
    const [selectedFields, setSelectedFields] = useState<string[]>(() => {
        if (currentFieldsConfig.length > 0) {
            return currentFieldsConfig
                .filter(field => field.fields_in_table)
                .sort((a, b) => a.order - b.order)
                .map(field => REVERSE_FIELD_MAPPING[field.field] || field.field)
        } else {
            return [
                "Opportunity Name",
                "Contact",
                "Stage",
                "Opportunity Value",
                "Status",
                "Opportunity Owner",
                "Tags",
                "Created On (+04)",
                "Updated On (+04)",
            ]
        }
    })

    const [addFields, setAddFields] = useState<any>(() => {
        if (currentFieldsConfig.length > 0) {
            return {
                "Other Details": [...currentFieldsConfig
                    .filter(field => !field.fields_in_table)
                    .sort((a, b) => a.order - b.order)
                    .map(field => REVERSE_FIELD_MAPPING[field.field] || field.field)]
            }
        } else {
            return {
                "Other Details": [
                    "Industry Type",
                    "Last Status Change Date (+04)",
                    "Last Stage Change Date (+04)",
                    "Days Since Last Stage Change Date (+04)",
                    "Days Since Last Status Change Date (+04)",
                    "Days Since Last Update (+04)",
                    "Business Name",
                ],
            }
        }
    })

    const toggleField = (field: string) => {
        if (field === "Opportunity Name") return // Don't allow toggling required field
        setSelectedFields((prev) =>
            prev.includes(field)
                ? prev.filter((f) => f !== field)
                : [...prev, field]
        )
        setAddFields((prev: any) => ({
            ...prev,
            "Other Details": prev["Other Details"].includes(field)
                ? prev["Other Details"].filter((f: string) => f !== field) // remove
                : [...prev["Other Details"], field], // add
        }));
    }

    const handleReorder = (newOrder: string[]) => {
        setSelectedFields(newOrder)
    }

    // Filter available fields based on search term
    const filteredAddFields = Object.entries(addFields).reduce((acc, [section, fields]: any) => {
        const filtered = fields.filter((field: string) =>
            field.toLowerCase().includes(searchTerm.toLowerCase()) &&
            !selectedFields.includes(field)
        )
        if (filtered.length > 0) {
            acc[section] = filtered
        }
        return acc
    }, {} as Record<string, string[]>)

    // const handleApply = async () => {
    //     // Get all available fields (selected + unselected)
    //     const allAvailableFields = [
    //         ...selectedFields,
    //         ...Object.values(addFields).flat().filter(field => !selectedFields.includes(field))
    //     ]


    //     // Prepare API request format
    //     const requestData = {
    //         listing: allAvailableFields.map((fieldName) => {
    //             const apiFieldName = FIELD_MAPPING[fieldName] || fieldName.toLowerCase().replace(/\s+/g, '_').replace(/\(\+04\)/g, '')
    //             const isInTable = selectedFields.includes(fieldName)
    //             const order = isInTable ? selectedFields.indexOf(fieldName) + 1 : allAvailableFields.indexOf(fieldName) + 1

    //             return {
    //                 field: apiFieldName,
    //                 order: order,
    //                 in_listing: true,
    //                 fields_in_table: isInTable
    //             }
    //         })
    //     }

    //     if (onFieldsUpdate) {
    //         try {
    //             await onFieldsUpdate(requestData)
    //             setIsOpen(false)
    //         } catch (error) {
    //             console.error('Error updating fields:', error)
    //             // Handle error (show toast, etc.)
    //         }
    //     } else {
    //         // If no callback provided, just close the panel
    //         console.log('No onFieldsUpdate callback provided')
    //         setIsOpen(false)
    //     }
    // }

    const handleApply = async () => {
        // Get all available fields (selected + unselected)
        const allAvailableFields = [
            ...selectedFields,
            ...Object.values(addFields)
                .flat()
                .filter((field: any) => !selectedFields.includes(field)),
        ];

        // Make sure all default fields are included in available fields
        defaultFields.forEach((df) => {
            if (!allAvailableFields.includes(df)) {
                allAvailableFields.push(df);
            }
        });

        // Prepare API request format
        const requestData = {
            listing: allAvailableFields.map((fieldName: any) => {
                const apiFieldName =
                    FIELD_MAPPING[fieldName] ||
                    fieldName
                        .toLowerCase()
                        .replace(/\s+/g, "_")
                        .replace(/\(\+04\)/g, "");

                const isSelected = selectedFields.includes(fieldName);
                const isDefault = defaultFields.includes(fieldName);

                // ✅ Rule: default field missing in selection => explicitly false
                const fieldsInTable = isSelected ? true : isDefault ? false : false;

                const order = isSelected
                    ? selectedFields.indexOf(fieldName) + 1
                    : allAvailableFields.indexOf(fieldName) + 1;

                return {
                    field: apiFieldName,
                    order,
                    in_listing: true,
                    fields_in_table: fieldsInTable,
                };
            }),
        };

        if (onFieldsUpdate) {
            try {
                await onFieldsUpdate(requestData);
                setIsOpen(false);
            } catch (error) {
                console.error("Error updating fields:", error);
                // Handle error (show toast, etc.)
            }
        } else {
            console.log("No onFieldsUpdate callback provided");
            setIsOpen(false);
        }
    };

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
                    <button onClick={() => {
                        setIsOpen(false);
                        setSelectedFields(() => {
                            if (currentFieldsConfig.length > 0) {
                                return currentFieldsConfig
                                    .filter(field => field.fields_in_table)
                                    .sort((a, b) => a.order - b.order)
                                    .map(field => REVERSE_FIELD_MAPPING[field.field] || field.field)
                            }
                            return [
                                "Opportunity Name",
                                "Contact",
                                "Stage",
                                "Opportunity Value",
                                "Status",
                                "Opportunity Owner",
                                "Tags",
                                "Created On (+04)",
                                "Updated On (+04)",
                            ]
                        })
                    }}>
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Search */}
                <div className="p-4 border-b">
                    <Input
                        placeholder="Search"
                        className="w-full px-3 py-2 "
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* Scrollable Content */}
                <div className="p-4 space-y-6 overflow-y-auto max-h-[calc(100vh-200px)]">
                    {/* Fields in Table */}
                    <div className="space-y-3">
                        <h3 className="text-md font-semibold mb-3 pb-3 border-b">Fields in Table</h3>
                        <SortableList
                            items={selectedFields}
                            onReorder={handleReorder}
                            selectedFields={selectedFields}
                            onToggle={toggleField}
                        />
                    </div>

                    {/* Add Fields */}
                    {Object.keys(filteredAddFields).length > 0 && (
                        <div>
                            <h3 className="text-md font-semibold mb-3 pb-3 border-b">Add Fields</h3>
                            {Object.entries(filteredAddFields).map(([section, fields]) => (
                                <div key={section} className="mb-4">
                                    <p className="text-xs font-medium text-gray-500 mb-2">
                                        {section}
                                    </p>
                                    <div className="space-y-2">
                                        {fields.map((field) => (
                                            <label
                                                key={field}
                                                className="flex items-center gap-3 text-sm cursor-pointer hover:bg-gray-50 p-2 rounded-md transition-colors"
                                                onClick={() => toggleField(field)}
                                            >
                                                <Checkbox
                                                    // checked={selectedFields.includes(field)}
                                                    onCheckedChange={() => toggleField(field)}
                                                    className="w-4 h-4"
                                                />
                                                {field}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="absolute bottom-0 w-full max-w-md bg-white border-t p-4 flex justify-end items-center gap-2">
                    <Button variant="outline" onClick={() => {
                        setIsOpen(false); setSelectedFields(() => {
                            if (currentFieldsConfig.length > 0) {
                                return currentFieldsConfig
                                    .filter(field => field.fields_in_table)
                                    .sort((a, b) => a.order - b.order)
                                    .map(field => REVERSE_FIELD_MAPPING[field.field] || field.field)
                            }
                            return [
                                "Opportunity Name",
                                "Contact",
                                "Stage",
                                "Opportunity Value",
                                "Status",
                                "Opportunity Owner",
                                "Tags",
                                "Created On (+04)",
                                "Updated On (+04)",
                            ]
                        })
                    }} className="px-8 py-6">
                        Cancel
                    </Button>
                    <Button className="px-8 py-6" onClick={handleApply}>
                        Apply
                    </Button>
                </div>
            </div>
        </>
    )
}

// Hook to manage fields configuration and API calls
export function useFieldsConfiguration() {
    const [fieldsConfig, setFieldsConfig] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const setReorderedOpportunitiesTableHeaders = useOpportunitiesStore((state) => state.setReorderedOpportunitiesTableHeaders)

    const updateFieldsConfiguration = async (requestData: any) => {
        setIsLoading(true)
        try {
            setIsLoading(false)
            const response = await updateOpportunityTableReorder(requestData)
            toast.success('Fields configuration updated successfully!', { duration: 3000 })
            setFieldsConfig(response?.opportunity_listing_settings?.listing)
            setReorderedOpportunitiesTableHeaders(response?.opportunity_listing_settings?.listing)
            return response?.opportunity_listing_settings?.listing
        } catch (error) {

        }
    }

    return {
        fieldsConfig,
        setFieldsConfig,
        updateFieldsConfiguration,
        isLoading
    }
}

export function getOpportunitiesColumnsFromConfig(
    baseProps: any,
    fieldsConfig: any[] = []
) {
    const baseColumns = getOpportunitiesColumns(baseProps)

    if (fieldsConfig.length === 0) {
        return baseColumns
    }

    // Filter and sort columns based on configuration
    const activeFields = fieldsConfig
        .filter(field => field.fields_in_table)
        .sort((a, b) => a.order - b.order)

    // Map configuration to actual columns
    return activeFields.map(fieldConfig => {
        const displayName = REVERSE_FIELD_MAPPING[fieldConfig.field] || fieldConfig.field

        // Find the matching base column
        const baseColumn = baseColumns.find((col: any) =>
            col.accessorKey === displayName ||
            col.accessorKey === fieldConfig.field
        )

        if (baseColumn) {
            return baseColumn
        }

        // Return a default column for unmapped fields
        return {
            accessorKey: fieldConfig.field,
            header: () => (
                <div className="font-bold text-[#64676E] cursor-pointer min-w-[100px] w-auto">
                    {displayName}
                </div>
            ),
            cell: ({ row }: any) => (
                <div className="font-semibold text-[#64676E] min-w-[100px] w-auto">
                    {row.original[fieldConfig.field] || '-'}
                </div>
            ),
        }
    })
}