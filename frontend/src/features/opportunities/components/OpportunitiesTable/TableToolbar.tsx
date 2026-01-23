import { Button } from "@/components/ui/button"
import { CirclePlus, Search } from "lucide-react"
import { useCallback, useEffect, useRef, useState, useMemo } from "react"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { useNavigate, useParams } from "@tanstack/react-router"
import { getPipelines } from "@/api/Opportunity"
import { AddOpportunityDialog } from "./AddOpportunityDialog"
import { usePermissionStore } from "@/stores/permissionStore"
import SwitchView from "./SwitchView"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { Input } from "@/components/ui/input"
import { useTranslation } from "react-i18next"
import { SearchableSelect } from "@/components/ui/searchable-dropdown"

type TableToolbarProps = {
    type: string
    opportunitiesData?: Record<string, unknown>[]
    pipelineData?: any[]
    hasData?: boolean
    setViewValue: (value: string) => void
}


const TableToolbar = ({ type, hasData = true, setViewValue }: TableToolbarProps) => {
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })

    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
    const pipelineData = useOpportunitiesStore((state) => state.pipelineData)

    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const setSearchedValue = useOpportunitiesStore((state) => state.setSearchedValue);
    const searchedValue = useOpportunitiesStore((state) => state.searchedValue);
    const [searchOpportunities, setSearchOpportunities] = useState(searchedValue.opportunity_name || '');
    const { t } = useTranslation();
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline);
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
    const permission = usePermissionStore((state) => state.permissions);
    const viewValue = useOpportunitiesStore((state) => state.viewValue);
    const { i18n } = useTranslation();
    const [searchPipelines, setSearchPipelines] = useState(searchedValue.name || '');
    const timeoutRefPipeline = useRef<NodeJS.Timeout | null>(null);

    const truncate = (text: string, max = 30) =>
        text.length > max ? text.slice(0, max) + "…" : text;

    // Async pipeline search state
    const [pipelineSearchResults, setPipelineSearchResults] = useState<{ label: string; value: string }[]>([]);
    const [isSearchingPipelines, setIsSearchingPipelines] = useState(false);

    // Initialize search results with initial data
    useEffect(() => {
        if (pipelineData) {
            setPipelineSearchResults(pipelineData.map((p: any) => ({ label: truncate(p.name), value: p.id.toString() })));
        }
    }, [pipelineData]);

    const handlePipelineSearch = useCallback(async (query: string) => {
        setIsSearchingPipelines(true);
        try {
            // If query is empty, we might want to reset to initial pipelineData or fetch default 10
            // But getPipelines with limit 10 handles specific search or default list.
            const res = await getPipelines({ name: query, limit: 10 }, i18n.language);
            setPipelineSearchResults(res.map((p: any) => ({ label: truncate(p.name), value: p.id.toString() })));
        } catch (error) {
            console.error("Failed to search pipelines", error);
        } finally {
            setIsSearchingPipelines(false);
        }
    }, [i18n.language]);





    const mergedPipelineOptions = useMemo(() => {
        const optionsMap = new Map<string, { label: string; value: string }>();

        // 1. Add currently selected pipeline if it exists
        if (selectedPipeline) {
            // Find in current pipelineData OR search results
            const inInitial = (pipelineData || []).find((p: any) => p.id.toString() === selectedPipeline.toString());
            const inSearch = (pipelineSearchResults || []).find((p: any) => p.value === selectedPipeline.toString());

            const pipe = inInitial || (inSearch ? { name: inSearch.label, id: inSearch.value } : null);

            if (pipe) {
                optionsMap.set(selectedPipeline.toString(), {
                    label: truncate((pipe as any).name || (pipe as any).label),
                    value: selectedPipeline.toString()
                });
            } else {
                optionsMap.set(selectedPipeline.toString(), {
                    label: t("common.loading"),
                    value: selectedPipeline.toString()
                });
            }
        }

        // 2. Add search results (which already contains initial data via useEffect)
        (pipelineSearchResults || []).forEach((opt) => {
            if (!optionsMap.has(opt.value)) {
                optionsMap.set(opt.value, opt);
            }
        });

        return Array.from(optionsMap.values());
    }, [selectedPipeline, pipelineData, pipelineSearchResults]);

    const handlePipelineChange = (value: string, setSelectedPipeline: (value: number) => void) => {
        setSelectedPipeline(Number(value));
        setSearchOpportunities('');
        setSearchedValue({ ...searchedValue, opportunity_name: '' });
    }

    if (!hasData) {
        return (
            <div className='flex w-full justify-end p-3'>
                <div className='flex items-center gap-2'>
                    {/* Add the dialog component */}
                    <AddOpportunityDialog
                        open={isAddDialogOpen}
                        onOpenChange={setIsAddDialogOpen}
                        pipeline={pipelineData.find((pipeline: any) => pipeline.id == selectedPipeline)}
                    />
                </div>
            </div>
        )
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearchOpportunities(value);

        if (timeoutRef.current) clearTimeout(timeoutRef.current);

        timeoutRef.current = setTimeout(() => {
            setSearchedValue({ opportunity_name: value });
        }, 1000); // only call store after user stops typing
    };

    const handlePipeline = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearchPipelines(value);

        if (timeoutRefPipeline.current) clearTimeout(timeoutRefPipeline.current);

        timeoutRefPipeline.current = setTimeout(() => {
            setSearchedValue({ name: value });
        }, 1000); // 1 second debounce
    };

    if (!hasData) {
        return (
            <div className='flex w-full justify-end p-3'>
                <div className='flex items-center gap-2'>
                    {/* Add the dialog component */}
                    <AddOpportunityDialog
                        open={isAddDialogOpen}
                        onOpenChange={setIsAddDialogOpen}
                        pipeline={pipelineData.find((pipeline: any) => pipeline.id == selectedPipeline)}
                    />
                </div>
            </div>
        )
    }

    if (type === 'pipeline') {
        return (
            <div className="flex justify-between items-center w-full p-3 flex-col lg:flex-row gap-3 lg:gap-0">
                <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search
                                className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-all
                                ${searchPipelines ? "text-blue-500" : "text-gray-500"}`}
                            />
                            <Input
                                type="text"
                                placeholder={t('common.search_pipeline')}
                                value={searchPipelines}
                                onChange={handlePipeline}
                                className={`pl-10 pr-4 py-2 border rounded-md w-full sm:w-72 xl:w-88 outline-none transition-all
                                ${searchPipelines
                                        ? "border-blue-400 text-dark font-normal"
                                        : "border-gray-300 text-gray-900 font-normal"}`}
                            />
                        </div>
                    </div>
                    <div className="flex gap-2 items-center">
                        {permission.includes('opportunities.add') &&
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="default" size="icon" className='hover:bg-(--crm-btnHover-color) bg-(--crm-btn-color) hover:shadow'
                                        onClick={() => {
                                            setSearchedValue({ name: '' })
                                            navigate({ to: `/${identifier}/opportunities/add/pipeline` })
                                        }}                                    >
                                        <CirclePlus className="h-4 w-4" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t('common.add_pipeline')}</p>
                                </TooltipContent>
                            </Tooltip>
                        }
                    </div>
                </div>
            </div>
        )
    } else if (type === 'opportunity') {
        return (
            <div className="flex justify-between items-center w-full pb-3 flex-col lg:flex-row gap-3 lg:gap-0">
                <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search
                                className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-all
                                ${searchOpportunities ? "text-blue-500" : "text-gray-500"}`}
                            />
                            <Input
                                type="text"
                                placeholder={t("opportunity.kanban_view.search_opportunity")}
                                value={searchOpportunities}
                                onChange={handleChange}
                                className={`pl-10 pr-4 py-2 border rounded-md w-full sm:w-[200px] xl:w-[280px] outline-none transition-all
                                    ${searchOpportunities
                                        ? "border-blue-400 text-dark font-normal"
                                        : "border-gray-300 text-gray-900 font-normal"}`}
                            />
                        </div>
                    </div>
                </div>
            </div>
        )
    } else {
        return (
            <div className="flex justify-between items-center w-full flex-col lg:flex-row lg:gap-0">
                <div className="flex flex-col sm:flex-row items-end sm:items-center justify-end sm:justify-between w-full gap-3">
                    <div className="flex items-center gap-2 w-full">
                        <div className="relative">
                            <Search
                                className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-all
                                ${searchOpportunities ? "text-blue-500" : "text-gray-500"}`}
                            />
                            <Input
                                type="text"
                                placeholder={t("opportunity.kanban_view.search_opportunity")}
                                value={searchOpportunities}
                                onChange={handleChange}
                                className={`pl-10 pr-4 py-2 border rounded-md w-full sm:w-[220px] xl:w-[280px] outline-none transition-all
                                    ${searchOpportunities
                                        ? "border-blue-400 text-dark font-normal"
                                        : "border-gray-300 text-gray-900 font-normal"}`}
                            />
                        </div>
                    </div>

                    {(viewValue === "grid" || viewValue === "list") && (
                        <SearchableSelect
                            value={selectedPipeline?.toString() || ""}
                            onValueChange={(value) => {
                                handlePipelineChange(value, setSelectedPipeline);
                            }}
                            onSearch={handlePipelineSearch}
                            searchResults={mergedPipelineOptions}
                            isLoading={isSearchingPipelines}
                            placeholder={t("opportunity.switch_tab.select_a_pipeline")}
                            searchPlaceholder={t("common.search_pipeline")}
                            className="w-full sm:w-[180px]"
                        />
                    )}

                    <div className="flex gap-2 items-center">
                        <SwitchView setViewValue={setViewValue} />
                    </div>
                </div>
            </div>
        )
    }
}

export default TableToolbar