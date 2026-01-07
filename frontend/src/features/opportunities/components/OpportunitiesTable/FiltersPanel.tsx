import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Check, ListFilter, X } from "lucide-react"
import {
    Popover,
    PopoverTrigger,
    PopoverContent,
} from "@/components/ui/popover"
import {
    Command,
    CommandInput,
    CommandList,
    CommandGroup,
    CommandItem,
    CommandEmpty,
} from "@/components/ui/command"
import { cn } from "@/lib/utils"
// import { getOpportunity } from "@/api/Opportunity"
// import { toast } from "sonner"
import { useFiltersData } from "@/hooks/useOpportunityFiltersData"
import { getOpportunity, getOpportunitiesByStage } from "@/api/Opportunity"
import { toast } from "sonner"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { TeamMemberMultiSelect } from "@/components/searchable-dropdowns/team-member-search"
import { useParams } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"


// label → API key
const apiKeyMap: Record<string, string> = {
    Owner: "owner_id",
    Followers: "followers_id",
    Status: "opportunity_status_id",
    "Opportunity Source": "opportunity_source",
    "Opportunity Value": "opportunity_value",
    // "Last Stage Change Date": "last_stage_changed_at_formatted_date",
    // "Last Status Change Date": "last_status_changed_at_formatted_date",
    // "Opportunity Won On": "won_at",
    // "Opportunity Lost On": "lost_at",
    // "Created On": "created_at",
    // "Updated On": "updated_at",
    
}

export const buildApiParams = (
    filters: { [key: string]: string[] },
    pipelineId: string,
    view: string,
    identifier: string,
    page: number = 1,
    lang?: string
) => {
    const params: Record<string, string | string[] | number> = {}
    params['pipeline_id'] = pipelineId;
    params['view'] = view;
    params['tenantname'] = identifier;
    params['page'] = page;
    if (lang) {
        params['lang'] = lang;
    }
    Object.entries(filters).forEach(([label, values]) => {
        if (values.length > 0) {
            const apiKey = apiKeyMap[label]
            if (apiKey) {
                params[apiKey] = values
            }
        }
    })

    return params
}

export const handleFilterChange = async (filters: { [key: string]: string[] }, setOpportunitiesData: any, viewValue: any, pipelineId: any, identifier: any) => {

    const params = buildApiParams(filters, pipelineId, viewValue, identifier)
    const { t, i18n } = useTranslation();
    //const { identifier } = useParams({ strict: false });

    try {
        if (viewValue == 'list') {
            var data = await getOpportunity(params);
            setOpportunitiesData(data)
        } else {
            const params: any = {
                tenantname: identifier,
                page: 1,
                view: 'grid',
                pipeline_id: pipelineId,
                lang: i18n.language,
            };
            Object.entries(filters).forEach(([label, values]) => {
                if (values.length > 0) {
                    const apiKey = apiKeyMap[label]
                    if (apiKey) {
                        params[apiKey] = values
                    }
                }
            })
            var data = await getOpportunitiesByStage(params);
            setOpportunitiesData(data)
        }
        // toast.success('Filter applied successfully', { duration: 3000 })
    } catch (error) {
        toast.error(t("filter_apply_failed", { error }), { duration: 3000 });
    }
}

const getDefinedValues = (option: any) => {
    if (typeof option === "string") {
        return [option]
    } else if (typeof option === "object" && option.name) {
        return option.name
    } else if (typeof option === "object" && option.username) {
        return (option.first_name || "") + " " + (option.last_name || "")
    } else if (typeof option === "object" && option.status) {
        return option.status
    }
}

export function MultiSelect({
    label,
    options,
    selected,
    onChange,
    className,
}: {
    label: string
    options: string[]
    selected: string[]
    onChange: (val: string[]) => void
    className?: string
}) {
    const [selectedValues, setSelectedValues] = useState<string[]>([])
    const { t , i18n} = useTranslation();
    const toggleOption = (val: string) => {
        if (selected.includes(val)) {
            onChange(selected.filter((s) => s !== val))
        } else {
            onChange([...selected, val])
        }
    }

    useEffect(() => {
        if (selected.length === 0) {
            setSelectedValues([])
        }
    }, [selected])
    
    useEffect(() => {
        setSelectedValues([])
    }, [i18n.language])

    return (
        <div className="space-y-1">
            <label className="text-sm font-medium">{label}</label>
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline"
                        className={cn(
                            "w-full justify-between text-muted-foreground overflow-clip",
                            className // ✅ FIXED — now className is used
                        )}>
                        {selectedValues.length > 0 ? selectedValues.join(", ") : `${t("common.select")} ${label}`}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="min-w-[400px] p-0 relative z-[100]">
                    <Command>
                        <CommandInput placeholder={`Search`} />
                        <CommandList>
                            <CommandEmpty> {t("filter.no_results_found")}</CommandEmpty>
                            <CommandGroup>
                                {options.map((option: any) => {
                                    const value = typeof option === "string" ? option : option.id;
                                    return (
                                        <CommandItem
                                            key={value}
                                            value={value}
                                            onSelect={() => {
                                                setSelectedValues((prev) => prev.includes(getDefinedValues(option)) ? prev.filter((s) => s !== getDefinedValues(option)) : [...prev, getDefinedValues(option)])
                                                toggleOption(value)
                                            }}
                                            className={cn("cursor-pointer text-black hover:bg-[#EEF0FE] hover:text-[var(--crm-btn-color)]", selected.includes(value) && "text-[var(--crm-btn-color)]")}
                                        >
                                            <div
                                                className={cn(
                                                    "mr-2 flex h-4 w-4 items-center justify-center rounded border border-[var(--crm-btn-color)] text-[var(--crm-btn-color)] bg-white",
                                                )}
                                            >
                                                {selected.includes(value) && (
                                                    <Check className="scale-125 bg-white rounded-sm border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]" />
                                                )}
                                            </div>
                                            {getDefinedValues(option)}
                                        </CommandItem>
                                    )
                                })}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        </div>
    )
}

export function PannelContent({ isOpen, setIsOpen, data }: any) {
    const [selectedFilters, setSelectedFilters] = useState<{ [key: string]: string[] }>({})

    const setActiveFilters = useOpportunitiesStore((state) => state.setActiveFilters)
    const activeFilters = useOpportunitiesStore((state) => state.activeFilters)
    const viewValue = useOpportunitiesStore((state) => state.viewValue)
    const setOpportunitiesData = useOpportunitiesStore((state) => state.setOpportunities)
    const pipelineId = useOpportunitiesStore((state) => state.selectedPipeline)
    const { identifier } = useParams({strict: false})
    const { t, i18n } = useTranslation();
    const { owners, statuses, sources } = useFiltersData(i18n.language);

    const filterConfig: Record<string, (item: any) => string | null | undefined> = {
        [t("opportunity.edit_opportunity.opportunity_value")]: (d) => d.opportunity_value,
    }

    useEffect(() => {
        if (isOpen && Object.keys(activeFilters).length > 0) {
            setSelectedFilters(activeFilters)
        }
    }, [isOpen, activeFilters])
    return (
        <div
            className={`fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-xl transform transition-transform duration-300 z-[100] 
        ${isOpen ? "translate-x-0" : "translate-x-full"}`}
        >
            {/* Header - NO CHANGES */}
            <div className="flex items-center justify-between p-4 border-b">
                <h2 className="text-lg font-semibold">{t("opportunity.add_opportunity.filters")}</h2>
                <button onClick={() => setIsOpen(false)}>
                    <X className="h-5 w-5" />
                </button>
            </div>

            {/* Scrollable Content - NO CHANGES */}
            <div className="p-4 space-y-4 overflow-y-auto max-h-[calc(100vh-80px)] pb-20">
                <TeamMemberMultiSelect
                    label= {t("opportunity.edit_opportunity.owner")}
                    value={selectedFilters.Owner ?? []}
                    onValueChange={(val) => setSelectedFilters((p) => ({ ...p, Owner: val }))}
                    className="bg-white"
                />

                <TeamMemberMultiSelect
                    label= {t("opportunity.edit_opportunity.label_followers")}
                    value={selectedFilters.Followers ?? []}
                    onValueChange={(val) => setSelectedFilters((p) => ({ ...p, Followers: val }))}
                    className="bg-white"
                />

                <MultiSelect
                    label= {t("opportunity.edit_opportunity.label_status")}
                    options={statuses}
                    selected={selectedFilters.Status ?? []}
                    onChange={(val) => setSelectedFilters((p) => ({ ...p, Status: val }))}
                    className="bg-white"
                />

                <MultiSelect
                    label={t("opportunity.edit_opportunity.opportunity_source")}
                    options={sources}
                    selected={selectedFilters['Opportunity Source'] ?? []}
                    onChange={(val) => setSelectedFilters((p) => ({ ...p, ['Opportunity Source']: val }))}
                    className="bg-white"
                />

                {Object.entries(filterConfig).map(([label, accessor]) => {
                    let allValues: string[] = []

                    if (label === "Owner") {
                        allValues = owners
                    } else {
                        allValues = Array.from(
                            new Set(data.map(accessor).filter((v: any) => v != null && v !== ""))
                        ) as string[]
                    }

                    return (
                        <MultiSelect
                            key={label}
                            label={label}
                            options={allValues}
                            selected={selectedFilters[label] ?? []}
                            onChange={(val) =>
                                setSelectedFilters((prev) => ({ ...prev, [label]: val }))
                            }
                            className="bg-white"
                        />
                    )
                })}
            </div>

            <div className="absolute bottom-0 w-full max-w-md bg-white border-t p-4 flex justify-end gap-2">
                <Button
                    variant="outline"
                    onClick={() => {
                        setActiveFilters({}) 
                        setSelectedFilters({})
                    }}
                >
                    {t("filter.reset")}
                </Button>
                <Button
                    onClick={() => {
                        if (viewValue == 'list') {
                            handleFilterChange(selectedFilters, setOpportunitiesData, viewValue, pipelineId, identifier)
                            setIsOpen(false)
                        } else {
                            setActiveFilters(selectedFilters)
                            setIsOpen(false)
                        }
                    }}
                    disabled={Object.keys(selectedFilters).length === 0}
                    className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
                >
                      {t("filter.apply")}
                </Button>
            </div>
        </div>
    )
}

export function FiltersPanel({ type, data }: any) {
    const [isOpen, setIsOpen] = useState(false)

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


    // const { data: opportunities, refetch, isLoading: isLoadingOpportunities } = useOpportunities(selectedFilters)
    // API state
    // const [owners, setOwners] = useState<string[]>([])

    // Fetch owners & followers from API
    // useEffect(() => {
    //     const fetchFilters = async () => {
    //         try {
    //             const ownersRes = await getEmployees()
    //             setOwners(ownersRes || [])
    //         } catch (err) {
    //             console.error("Failed to fetch owners/followers", err)
    //         }
    //     }
    //     fetchFilters()
    // }, [])

    // mapping filters → data fields
  const { t } = useTranslation();

    return (
        <>
            {/* Toggle Button */}
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant="outline"
                        size="icon"
                        className={`hover:bg-gray-400 hover:shadow ${type === "grid" ? "w-auto" : ""} px-2 border-gray-300 border bg-white`}
                        onClick={() => setIsOpen(true)}
                    >
                        <ListFilter className="w-[24px] h-[24px] text-black" />
                        {/* {type === "grid" && <span>Filters</span>} */}
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{t("opportunity.add_opportunity.filters")}</p>
                </TooltipContent>
            </Tooltip>


            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/40 z-[90]"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Side Panel */}
            <PannelContent isOpen={isOpen} setIsOpen={setIsOpen} data={data} />
        </>
    )
}