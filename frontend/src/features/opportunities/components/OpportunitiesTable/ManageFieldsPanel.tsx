import { useEffect, useState } from "react"
import { X, GripVertical, Settings } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { updateOpportunityTableReorder } from "@/api/Opportunity"
import { toast } from "sonner"
import { getOpportunitiesColumns } from "@/components/common-table/columns/opportunitiesColumns"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { Checkbox } from "@/components/ui/checkbox"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { useTranslation } from "react-i18next"


const defaultFields = [
    "Opportunity Name",
    "Contact",
    "Stage",
    "Opportunity Value",
    "Status",
    "Opportunity Owner",
    "Tags",
    "Created On",
    "Updated On",
];

// Columns that are always visible and cannot be toggled or reordered by the user
const MANDATORY_FIELDS = ["Opportunity Name", "Actions"];

// Field mapping for display names to API field names
const FIELD_MAPPING: any = {
    'Opportunity Name': 'opportunity_name',
    'Stage': 'stage',
    'Contact': 'contact',
    'Opportunity Value': 'opportunity_value',
    'Status': 'status',
    'Opportunity Owner': 'opportunity_owner',
    'Tags': 'tags',
    'Created On': 'created_at_formatted_date',
    'Updated On': 'updated_at_formatted_date',
    'Industry Type': 'industry_type',
    'Last Status Change Date': 'last_status_changed_at_formatted_date',
    'Last Stage Change Date': 'last_stage_changed_at_formatted_date',
    'Days Since Last Stage Change Date': 'days_since_last_stage_change_date',
    'Days Since Last Status Change Date': 'days_since_last_status_change_date',
    'Days Since Last Update': 'days_since_last_update',
    'Business Name': 'business_name'
}

// Reverse mapping for API field names to display names
const REVERSE_FIELD_MAPPING = Object.fromEntries(
    Object.entries(FIELD_MAPPING).map(([key, value]) => [value, key])
)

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
    const { t } = useTranslation();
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
            {items
                .filter((field) => field !== "Actions") // Actions is always shown automatically
                .map((field) => {
                // Recompute index relative to full items array for drag-lock logic
                const originalIndex = items.indexOf(field);
                return (
                <div
                    key={field}
                    draggable={originalIndex !== 0} // ❌ prevent dragging "Opportunity Name"
                    onDragStart={(e) => handleDragStart(e, originalIndex)}
                    onDragOver={(e) => handleDragOver(e, originalIndex)}
                    onDragEnd={handleDragEnd}
                    className={`flex items-center gap-3 p-2 rounded-md  cursor-move transition-all duration-300 ease-in-out
            ${originalIndex === 0
                            ? "bg-gray-200 cursor-not-allowed"
                            : "bg-white hover:shadow-md"
                        }
            ${draggingIndex === originalIndex ? "opacity-50 scale-[0.98]" : ""}
          `}
                >
                    <GripVertical className="h-4 w-4 text-gray-400" />
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={selectedFields.includes(field)}
                            onChange={() => onToggle(field)}
                            disabled={MANDATORY_FIELDS.includes(field)}
                            className="
                              w-5 h-5 rounded border-[1.5px] border-gray-300 bg-white
                              shadow-none appearance-none cursor-pointer
                              checked:bg-[#EEF0FE] checked:border-(--crm-btn-color)
                              relative
                              after:content-['✓'] after:absolute after:inset-0
                              after:flex after:items-center after:justify-center
                              after:text-[12px] after:font-bold after:text-(--crm-btn-color)
                              checked:after:opacity-100 after:opacity-0
                              disabled:opacity-50 disabled:cursor-not-allowed
                            "
                        />
                        <span className="text-sm font-medium"> {t(`opportunity.${FIELD_MAPPING[field] ?? field.trim().toLowerCase().replace(/\s+/g, "_")}`)}</span>
                    </label>
                </div>
                );
            })}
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
                .filter((field) => field.fields_in_table)
                .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) // ✅ safe sort
                .map((field) => REVERSE_FIELD_MAPPING[field.field] || field.field);
        } else {
            return [
                "Opportunity Name",
                "Contact",
                "Stage",
                "Opportunity Value",
                "Status",
                "Opportunity Owner",
                "Tags",
                "Created On",
                "Updated On",
            ];
        }
    });

    const [addFields, setAddFields] = useState<any>(() => {
        if (currentFieldsConfig.length > 0) {
            return {
                "Other Details": currentFieldsConfig
                    .filter((field) => !field.fields_in_table)
                    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) // ✅ safe sort
                    .map((field) => REVERSE_FIELD_MAPPING[field.field] || field.field)
            };
        } else {
            return {
                "Other Details": [
                    "Industry Type",
                    "Last Status Change Date",
                    "Last Stage Change Date",
                    "Days Since Last Stage Change Date",
                    "Days Since Last Status Change Date",
                    "Days Since Last Update",
                    "Business Name",
                ],
            };
        }
    });

    useEffect(() => {
        if (currentFieldsConfig.length > 0) {
            setAddFields({
                "Other Details": currentFieldsConfig
                    .filter((field) => !field.fields_in_table)
                    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) // ✅ safe sort
                    .map((field) => REVERSE_FIELD_MAPPING[field.field] || field.field)
            })
            setSelectedFields(currentFieldsConfig
                .filter((field) => field.fields_in_table)
                .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) // ✅ safe sort
                .map((field) => REVERSE_FIELD_MAPPING[field.field] || field.field))
        }
    }, [currentFieldsConfig])

    useEffect(() => {
        const main = document.querySelector("main")
        if (!main) return

        const firstDiv = main.querySelector(":scope > div")
        if (!firstDiv) return

        if (isOpen) {
            firstDiv.classList.remove("sticky")
        } else {
            firstDiv.classList.add("sticky")
        }

        // optional cleanup (in case component unmounts while open)
        return () => {
            firstDiv.classList.add("sticky")
        }
    }, [isOpen])

    const toggleField = (field: string) => {
        if (MANDATORY_FIELDS.includes(field)) return // Don't allow toggling mandatory fields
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

    // Filter available fields based on search term, excluding mandatory fields
    const filteredAddFields = Object.entries(addFields).reduce((acc, [section, fields]: any) => {
        const filtered = fields.filter((field: string) =>
            field.toLowerCase().includes(searchTerm.toLowerCase()) &&
            !selectedFields.includes(field) &&
            !MANDATORY_FIELDS.includes(field) // never show mandatory fields in the "Add Fields" list
        )
        if (filtered.length > 0) {
            acc[section] = filtered
        }
        return acc
    }, {} as Record<string, string[]>)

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

        // Prepare API request format — exclude mandatory-only columns like "Actions" (they have no API mapping)
        const requestData = {
            listing: allAvailableFields
                .filter((fieldName: any) => !MANDATORY_FIELDS.includes(fieldName) || fieldName === "Opportunity Name") // keep Opportunity Name (it IS an API field), drop Actions
                .map((fieldName: any) => {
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
     const { t } = useTranslation();

    return (
        <>
            {/* Toggle Button */}
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" className={`hover:bg-gray-400 hover:shadow ${type === "grid" ? "w-auto" : ""} px-4 border-gray-300 border bg-white`} onClick={() => setIsOpen(true)}>
                        <Settings className="w-6 h-6 text-black" />
                        {type === "grid" ? "Manage Fields" : ""}
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{t("common.manage_fields")}</p>
                </TooltipContent>
            </Tooltip>

            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/40 z-90"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Side Panel */}
            <div
                className={`fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-xl transform transition-transform duration-300 z-100 
                ${isOpen ? "translate-x-0" : "translate-x-full"}`}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b">
                    <h2 className="text-lg font-semibold">{t("common.manage_fields")}</h2>
                    <button onClick={() => {
                        setIsOpen(false);
                        setSelectedFields(() => {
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
                                    "Created On",
                                    "Updated On",
                                ]
                            }
                        })
                    }}>
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Search */}
                <div className="p-4 border-b">
                    <Input
                        placeholder={t("common.search")}
                        className="w-full px-3 py-2 "
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* Scrollable Content */}
                <div className="p-4 space-y-6 overflow-y-auto max-h-[calc(100vh-200px)]">
                    {/* Fields in Table */}
                    <div className="space-y-3">
                        <h3 className="text-md font-semibold mb-3 pb-3 border-b">{t("opportunity.settings.fields_in_table")} </h3>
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
                            <h3 className="text-md font-semibold mb-3 pb-3 border-b">{t("opportunity.settings.add_fields")}</h3>
                            {Object.entries(filteredAddFields).map(([section, fields]) => (
                                <div key={section} className="mb-4">
                                    <p className="text-xs font-medium text-gray-500 mb-2">
                                         {t(section === "Other Details" ? "opportunity.settings.other_details" : section)}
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
                                                 {t(`opportunity.${FIELD_MAPPING[field] ??field.trim().toLowerCase().replace(/\s+/g, "_")}`)}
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
                                "Created On",
                                "Updated On",
                            ]
                        })
                    }} className="">
                        {t("common.cancel")}
                    </Button>
                    <Button className=" bg-(--crm-btn-color) hover:bg-(--crm-btnHover-color)" onClick={handleApply}>
                        {t("common.apply")}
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
    const { t } = useTranslation();

    const updateFieldsConfiguration = async (requestData: any) => {
        setIsLoading(true)
        try {
            setIsLoading(false)
            const response = await updateOpportunityTableReorder(requestData)
            toast.success(t("opportunity.fields_configuration_updated_successfully"), { duration: 3000 })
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

    // The Actions column is always mandatory — always appended last
    const actionsColumn = baseColumns.find((col: any) => col.accessorKey === 'Actions')

    if (fieldsConfig.length === 0) {
        return baseColumns
    }

    // Filter and sort columns based on configuration
    const activeFields = fieldsConfig
        .filter(field => field.fields_in_table)
        .sort((a, b) => a.order - b.order)

    // Map configuration to actual columns
    const configuredColumns = activeFields.map(fieldConfig => {
        const displayName = REVERSE_FIELD_MAPPING[fieldConfig.field]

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
                <div className="font-bold text-black cursor-pointer min-w-[188px] w-auto">
                    {displayName}
                </div>
            ),
            cell: ({ row }: any) => (
                <div className="font-semibold text-black min-w-[188px] w-auto">
                    {row.original[fieldConfig.field] || '-'}
                </div>
            ),
        }
    })

    // Always append the Actions column at the end (mandatory, not configurable)
    if (actionsColumn) {
        configuredColumns.push(actionsColumn)
    }

    return configuredColumns
}