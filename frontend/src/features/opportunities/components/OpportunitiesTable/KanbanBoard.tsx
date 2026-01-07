"use client"

import { useEffect, useState, useRef, useCallback, useMemo } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import MessageSquareMoreIcon from '@/assets/Opportunity/MessageSquareMoreIcon.svg'
import TaskIcon from '@/assets/Opportunity/TaskIcon.svg'
import NotesIcon from '@/assets/Opportunity/NotesIcon.svg'
import EmailIcon from '@/assets/Opportunity/EmailIcon.svg'
import DollorIcon from '@/assets/Opportunity/dollorIcon.svg'
import BusinessName from '@/assets/Opportunity/businessName.svg'
import BusinessSource from '@/assets/Opportunity/businessSource.svg'
import OpportunityAmount from '@/assets/Opportunity/opportunityAmount.svg'
import { CirclePlus, PhoneIcon, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useNavigate, useParams } from '@tanstack/react-router'
import { getOpportunitiesByStage, getOpportunityStages, reorderOpportunity, updateOpportunity } from "@/api/Opportunity"
import { toast } from "sonner"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { AddOpportunityDialog } from "./AddOpportunityDialog"
import { EmptyCardState } from "@/features/contacts/components/EmptyCard/EmptyState"
import showEmptyIconOpportunity from "@/assets/Opportunity/tableListEmptyOpportunity.svg"
import { Separator } from "@/components/ui/separator"
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { buildApiParams } from "./FiltersPanel"
import { useTranslation } from "react-i18next"


type Deal = {
    id: string
    name: string
    opp_name: string
    business: string
    value: string
    owner: { name: string; avatar: string; fallback: string }
    status: "Open" | "Lost" | "Abandon" | "Won"
    avatar: string
    contact_id: string
    source: string
}

type Column = {
    id: string
    title: string
    color: string
    deals: Deal[]
    pipeline: {
        id: number
        name: string
        stages: { id: number; name: string }[]
    }
    totalAmount: number
    count: number
    currentPage: number
    hasMore: boolean
    isLoadingMore: boolean
}

// Drag state tracker
let dragInProgress = false;

// Throttle utility function
function throttle<T extends (...args: any[]) => any>(
    func: T,
    delay: number
): (...args: Parameters<T>) => void {
    let timeoutId: NodeJS.Timeout | null = null;
    let lastRan = 0;

    return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
        const now = Date.now();

        if (now - lastRan >= delay) {
            func.apply(this, args);
            lastRan = now;
        } else {
            if (timeoutId) clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                func.apply(this, args);
                lastRan = Date.now();
            }, delay - (now - lastRan));
        }
    };
}


function DraggableCard({ deal }: { deal: Deal }) {
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false });
    const [isDragging, setIsDragging] = useState(false);
    const setEditOpportunityActiveTab = useOpportunitiesStore((state) => state.setEditOpportunityActiveTab)

    const colorClasses = [
        'bg-[#027A48] text-white',
        'bg-[#175CD3] text-white',
        'bg-[#C11574] text-white',
    ]

    const handleDragStart = (e: React.DragEvent) => {
        setIsDragging(true);
        dragInProgress = true;

        e.dataTransfer.setData("dealId", deal.id);
        e.dataTransfer.setData("stageName", deal.id); // Store for later use
        e.dataTransfer.effectAllowed = "move";

        if (e.currentTarget instanceof HTMLElement) {
            e.currentTarget.style.opacity = "0.5";
        }
    };

    const handleDragEnd = (e: React.DragEvent) => {
        setIsDragging(false);

        if (e.currentTarget instanceof HTMLElement) {
            e.currentTarget.style.opacity = "1";
        }

        setTimeout(() => {
            dragInProgress = false;
        }, 100);
    };

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!isDragging) {
            navigate({
                to: `/${identifier}/opportunities/edit/opportunity?id=${deal.id}&contact_id=${deal.contact_id}`
            });
        }
    };
     const { t } = useTranslation();

    return (
        <div
            draggable
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onClick={handleClick}
            className={cn(
                "transition-all duration-200 ease-in-out cursor-grab active:cursor-grabbing",
                isDragging && "opacity-50"
            )}
        >
            <Card className="shadow-none rounded-xl border-[1.5px] border-[#F4F3FF] hover:border-[#5D5BD4] w-[308px] bg-white py-3">
                <div className="relative px-3 bg-white">
                    <Badge
                        className={cn(
                            "absolute top-2 right-2 rounded-md text-[10px] px-2 py-1",
                            deal.status === "Open" && "bg-blue-100 text-blue-700",
                            deal.status === "Lost" && "bg-red-100 text-red-700",
                            deal.status === "Abandon" && "bg-yellow-100 text-yellow-700",
                            deal.status === "Won" && "bg-green-100 text-green-700"
                        )}
                    >
                        {deal.status}
                    </Badge>

                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <p className="font-medium text-lg capitalize max-w-[240px] truncate">{deal.opp_name}</p>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        {deal.opp_name}
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                            
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={BusinessName} alt="" />
                            <p className="text-xs text-gray-500">
                                {deal?.business ? "Business Name: " : t("opportunity.list_opportunity.name")}:&nbsp;
                                <span className="text-black font-semibold">
                                    {deal?.business || deal?.name || t("common.na")}
                                </span>
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={BusinessSource} alt="" />
                            <p className="text-xs text-gray-500">
                               {t("opportunity.list_opportunity.opportunity_source")}: <span className="text-black font-semibold">{deal.source || t("common.na")}</span>
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={OpportunityAmount} alt="amt" />
                            <p className="text-xs text-gray-500">
                                {t("opportunity.list_opportunity.opportunity_amount")}: <span className="font-semibold text-black">$ {formatAmount(Number(deal?.value?.split("$")[1] ?? 0))}</span>
                            </p>
                        </div>

                        <Separator />

                        <div className="flex items-center justify-between">
                            <div className="flex items-center mt-1 gap-3">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={deal.owner.avatar} />
                                    <AvatarFallback className={colorClasses[Math.floor(Math.random() * colorClasses.length)]}>
                                        {deal.owner.fallback}
                                    </AvatarFallback>
                                </Avatar>
                            </div>
                            <TooltipProvider>
                                <div className="flex items-center gap-4">
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e) => {
                                                e.stopPropagation();
                                                setEditOpportunityActiveTab("calls");
                                                handleClick(e)
                                            }}>
                                                <PhoneIcon className="w-3 h-3" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>    {t("opportunity.list_opportunity.call")}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e) => {
                                                e.stopPropagation();
                                                setEditOpportunityActiveTab("text");
                                                handleClick(e)
                                            }}>
                                                <img src={MessageSquareMoreIcon} className="w-3 h-3" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p> {t("opportunity.list_opportunity.message")}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e) => {
                                                e.stopPropagation();
                                                setEditOpportunityActiveTab("email");
                                                handleClick(e)
                                            }}>
                                                <img src={EmailIcon} alt="" className="text-black w-8 h-8" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.email")}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e) => {
                                                e.stopPropagation();
                                                setEditOpportunityActiveTab("notes");
                                                handleClick(e)
                                            }}>
                                                <img src={NotesIcon} alt="" className="text-black w-4 h-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.notes")}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e) => {
                                                e.stopPropagation();
                                                setEditOpportunityActiveTab("tasks");
                                                handleClick(e)
                                            }}>
                                                <img src={TaskIcon} alt="" className="text-black w-4 h-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.task")}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                            </TooltipProvider>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    )
}

function formatAmount(value: number) {
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
}


function Column({
    column,
    onDrop,
    onAddOpportunity,
    onLoadMore,
}: {
    column: Column
    onDrop: (e: React.DragEvent, stageName: string) => void
    onAddOpportunity: () => void
    onLoadMore: () => void
}) {
    const [isOver, setIsOver] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const observerRef = useRef<IntersectionObserver | null>(null);
    const loadMoreRef = useRef<HTMLDivElement>(null);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setIsOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        if (e.currentTarget === e.target) {
            setIsOver(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsOver(false);
        onDrop(e, column.title); // Pass stage name instead of ID
    };

    // Keep track of latest props to avoid stale closures in throttled function
    const latestProps = useRef({ column, onLoadMore });
    useEffect(() => {
        latestProps.current = { column, onLoadMore };
    });

    // Throttled load more function (500ms throttle)
    const throttledLoadMore = useMemo(
        () => throttle(() => {
            const { column, onLoadMore } = latestProps.current;
            if (column.hasMore && !column.isLoadingMore) {
                onLoadMore();
            }
        }, 500),
        []
    );

    // Intersection Observer for infinite scroll
    useEffect(() => {
        if (!loadMoreRef.current || !column.hasMore || column.isLoadingMore) return;

        observerRef.current = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    throttledLoadMore();
                }
            },
            {
                threshold: 0.1,
                rootMargin: '50px' // Start loading slightly before reaching the end
            }
        );

        observerRef.current.observe(loadMoreRef.current);

        return () => {
            if (observerRef.current) {
                observerRef.current.disconnect();
            }
        };
    }, [column.hasMore, column.isLoadingMore, throttledLoadMore]);
     const { t } = useTranslation();

    return (
        <Card
            ref={scrollRef}
            className={cn(
                "min-w-[340px] p-2 shadow-sm min-h-[836px] h-fit overflow-y-auto max-h-[75vh] border-none pt-0 bg-[#F9F9FF] rounded-md gap-3 transition-all duration-200",
                isOver && "ring-2 ring-[#5D5BD4] bg-[#F3F4FF]"
            )}
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            {/* Header */}
            <div className="flex items-center justify-between sticky top-0 z-10 pt-5 bg-[#F9F9FF]">
                <div className="w-full">
                    <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                            <h3 className="text-xs font-semibold text-[#64748B] uppercase pb-1">
                                {column.title}
                            </h3>
                            <div className="flex items-center justify-between w-full">
                                <h3>
                                    <div className="flex items-center gap-2 text-xs">
                                        <p className="flex items-center gap-2">
                                            <img src={DollorIcon} className="w-4 h-4" alt="price" />
                                            <span className="text-black font-semibold">$ {formatAmount(Number(column?.totalAmount?.toFixed(2)))}</span>
                                        </p>
                                        <span className="text-[#64748B]">{column.count}  {t("opportunity.list_opportunity.leads")}</span>
                                    </div>
                                </h3>
                            </div>
                        </div>
                        <CirclePlus
                            className="h-5 w-5 cursor-pointer hover:scale-110 transition-transform"
                            onClick={onAddOpportunity}
                        />
                    </div>
                </div>
            </div>

            {/* Cards */}
            <div className="flex flex-col gap-3 mt-3 justify-center items-center">
                {column.deals.length === 0 && !column.isLoadingMore ? (
                    <div className="text-sm text-gray-400 text-center py-8">
                      {t("opportunity.list_opportunity.drop_here")}
                    </div>
                ) : (
                    <>
                        {column.deals.map((deal) => (
                            <DraggableCard key={deal.id} deal={deal} />
                        ))}

                        {/* Load more trigger */}
                        {column.hasMore && (
                            <div ref={loadMoreRef} className="w-full py-4 flex justify-center">
                                {column.isLoadingMore && (
                                    <Loader2 className="h-6 w-6 animate-spin text-[#5D5BD4]" />
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>
        </Card>
    )
}

// Transform API data to Deal format
function transformApiDataToDeal(apiDeal: Record<string, any>): Deal {
    return {
        id: String(apiDeal.opportunity_id),
        opp_name: apiDeal.opportunity_name || "Untitled",
        business: apiDeal.business_name || "",
        name: apiDeal.contact_name || "",
        value: `$${parseFloat(apiDeal.opportunity_amount || 0).toFixed(2)}`,
        owner: {
            name: apiDeal.owner_name || "Unknown",
            avatar: apiDeal.owner_avatar || "",
            fallback: (apiDeal.owner_name?.[0] || "U").toUpperCase(),
        },
        status: apiDeal.status || "Open",
        avatar: "",
        contact_id: apiDeal.contact_id || "",
        source: apiDeal.source || ""
    };
}

export function KanbanBoardSkeleton() {
    return (
        <div className="flex gap-4 overflow-x-auto p-6 pl-4 animate-pulse">
            {Array.from({ length: 5 }).map((_, colIdx) => (
                <div
                    key={colIdx}
                    className="min-w-[340px] p-2 shadow-sm min-h-[836px] h-fit overflow-y-auto max-h-[75vh] border-none pt-0 bg-gray-100 rounded-md gap-3"
                >
                    <div className="flex items-center justify-between sticky top-0 z-10 pt-5 bg-gray-100" />
                    <div className="flex flex-col gap-3 mt-3 justify-center items-center">
                        {Array.from({ length: 1 }).map((_, i) => (
                            <div
                                key={i}
                                className="shadow-none border-[1.5px] border-[#F4F3FF] w-[308px] bg-white py-3 rounded-md h-[191px]"
                            />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

// Main Board
export default function KanbanBoard() {
    const [columns, setColumns] = useState<Column[]>([]);
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline);
    const [openAddDialog, setOpenAddDialog] = useState<boolean>(false);
    const [columnData, setColumnData] = useState<any>(null);
    const { identifier } = useParams({ strict: false });
    const { i18n, t } = useTranslation();
    const queryClient = useQueryClient();

    const activeFilters = useOpportunitiesStore((state) => state.activeFilters)

    // Fetch stages
    const { data: stages, isLoading: stagesLoading } = useQuery({
        queryKey: ['opportunity-stages', selectedPipeline, i18n.language],
        queryFn: async () => {
            if (!selectedPipeline) return [];
            return await getOpportunityStages(selectedPipeline, "all", i18n.language);
        },
        enabled: !!selectedPipeline,
    });

    const searchedValue = useOpportunitiesStore((state) => state.searchedValue);

    // Fetch initial opportunities
    const { data: opportunitiesData, isLoading: opportunitiesLoading } = useQuery({
        queryKey: ['opportunities-kanban', selectedPipeline, identifier, activeFilters, searchedValue, i18n.language],
        queryFn: async () => {
            if (!selectedPipeline || !identifier) return null;

            // ⭐ CHANGED: Use buildApiParams with activeFilters
            const params: any = buildApiParams(
                activeFilters,
                selectedPipeline,
                'grid',
                identifier,
                1,
                i18n.language
            );

             // Add search value
             if (searchedValue) {
                if (typeof searchedValue === 'string') {
                    params.opportunity_name = searchedValue;
                } else {
                    if (searchedValue.opportunity_name) {
                        params.opportunity_name = searchedValue.opportunity_name;
                    }
                    if (searchedValue.name) {
                        params.name = searchedValue.name;
                    }
                }
             }

            const response = await getOpportunitiesByStage(params as any);
            return response;
        },
        enabled: !!selectedPipeline && !!identifier,
        staleTime: 30000,
        refetchOnWindowFocus: false,
        placeholderData: keepPreviousData,
    });

    // Initialize columns from stages and opportunities data
    useEffect(() => {
        if (!stages || !opportunitiesData) return;

        const stageColors: string[] = [
            "bg-blue-500",
            "bg-yellow-500",
            "bg-red-800",
            "bg-green-500",
            "bg-gray-400",
        ];

        const newColumns: Column[] = stages.map((stage: any, index: number) => {
            const stageName = stage.name;
            const stageData = opportunitiesData[stageName];

            const deals: Deal[] = [];
            let total = 0;
            let count = 0;

            if (stageData) {
                total = parseFloat(stageData.total || "0");
                count = stageData.count || 0;

                // Extract deals from numeric keys
                Object.keys(stageData).forEach(key => {
                    if (!isNaN(Number(key))) {
                        deals.push(transformApiDataToDeal(stageData[key]));
                    }
                });
            }

            return {
                id: String(stage.id),
                title: stageName,
                color: stageColors[index % 5],
                deals,
                pipeline: {
                    id: stage.pipeline_id || 0,
                    name: stage.pipeline_name || "",
                    stages: stages
                },
                totalAmount: total,
                count: count,
                currentPage: 1,
                hasMore: deals.length < count,
                isLoadingMore: false
            };
        });

        setColumns(newColumns);
    }, [stages, opportunitiesData, i18n.language]);

    // Load more opportunities for a specific stage with throttling
    const loadMoreForStage = useCallback(async (stageName: string) => {
        const column = columns.find(col => col.title === stageName);
        if (!column || !column.hasMore || column.isLoadingMore || !selectedPipeline) return;

        const nextPage = column.currentPage + 1;

        setColumns(prev => prev.map(col =>
            col.title === stageName
                ? { ...col, isLoadingMore: true }
                : col
        ));

        try {
            // ⭐ CHANGED: Use buildApiParams with activeFilters
            const params: any = buildApiParams(
                activeFilters,
                selectedPipeline,
                'grid',
                identifier as string,
                nextPage,
                i18n.language
            );
            params.stage_id = column.id; // Pass stage_id to trigger specific stage pagination

            // Add search value
             if (searchedValue) {
                if (typeof searchedValue === 'string') {
                    params.opportunity_name = searchedValue;
                } else {
                    if (searchedValue.opportunity_name) {
                        params.opportunity_name = searchedValue.opportunity_name;
                    }
                    if (searchedValue.name) {
                        params.name = searchedValue.name;
                    }
                }
             }

            const response = await getOpportunitiesByStage(params as any);
            const newStageData = response[stageName];

            if (newStageData) {
                const newDeals: Deal[] = [];
                Object.keys(newStageData).forEach(key => {
                    if (!isNaN(Number(key))) {
                        newDeals.push(transformApiDataToDeal(newStageData[key]));
                    }
                });

                setColumns(prev => prev.map(col => {
                    if (col.title === stageName) {
                         // Deduplicate
                         const existingIds = new Set(col.deals.map(d => d.id));
                         const uniqueNewDeals = newDeals.filter(d => !existingIds.has(d.id));

                        const updatedDeals = [...col.deals, ...uniqueNewDeals];
                        return {
                            ...col,
                            deals: updatedDeals,
                            currentPage: nextPage,
                            hasMore: uniqueNewDeals.length > 0 && updatedDeals.length < col.count, // Updated condition
                            isLoadingMore: false
                        };
                    }
                    return col;
                }));
            } else {
                setColumns(prev => prev.map(col =>
                    col.title === stageName
                        ? { ...col, hasMore: false, isLoadingMore: false }
                        : col
                ));
            }
        } catch (_error) {
            // console.error("Error loading more opportunities:", _error);
            toast.error(t("opportunity.kanban_view.load_more_opportunities_failed"), { duration: 3000 });

            setColumns(prev => prev.map(col =>
                col.title === stageName
                    ? { ...col, isLoadingMore: false }
                    : col
            ));
        }
    }, [columns, selectedPipeline, identifier, activeFilters, i18n.language, searchedValue, t]);

    // Mutation for reordering deals
    const reorderMutation = useMutation({
        mutationFn: async ({ stageId, order }: { stageId: string; order: any[] }) => {
            return await reorderOpportunity({
                opportunity_stage_id: stageId,
                order: order
            });
        },
        onError: (_error) => {
            // console.error("Reorder error:", _error);
            toast.error(t("opportunity.kanban_view.reorder_deals_failed"), { duration: 3000 });
        }
    });

    // Mutation for updating opportunity stage
    const updateStageMutation = useMutation({
        mutationFn: async ({ dealId, stageId, contact_id, opportunity_name }: {
            dealId: number;
            stageId: string;
            contact_id?: string
            opportunity_name?: string
        }) => {
            return await updateOpportunity(dealId, {
                opportunity_stage_id: stageId,
                opportunity_name: opportunity_name,
                contact_id: contact_id,
                _method: "PUT"
            });
        },
        onSuccess: (_, variables) => {
            const stageName = columns.find(col => col.id === variables.stageId)?.title;
            // toast.success(`Successfully moved to ${stageName}`, { duration: 3000 });
            toast.success(
                t("opportunity.kanban_view.deal_moved_successfully", { stage: stageName }),
                { duration: 3000 }
            );


            // Refetch to get updated data
            queryClient.invalidateQueries({ queryKey: ['opportunities-kanban'] });
        },
        onError: (_error) => {
            // console.error("Update stage error:", _error);
            toast.error(t("opportunity.kanban_view.opportunity_stage_update_failed"), { duration: 3000 });
        }
    });

    // const handleDrop = async (e: React.DragEvent, targetStageName: string) => {
    //     e.preventDefault();

    //     if (dragInProgress === false) return;

    //     const dealId = e.dataTransfer.getData("dealId");
    //     if (!dealId) return;

    //     let sourceStageName: string | null = null;
    //     let draggedDeal: Deal | null = null;

    //     const previousColumns = [...columns];

    //     // Find the source column and deal
    //     for (const col of previousColumns) {
    //         const dealIndex = col.deals.findIndex((d) => String(d.id) === String(dealId));
    //         if (dealIndex !== -1) {
    //             draggedDeal = col.deals[dealIndex];
    //             sourceStageName = col.title;
    //             break;
    //         }
    //     }

    //     if (!draggedDeal || !sourceStageName) {
    //         console.error("Invalid drag operation");
    //         return;
    //     }

    //     // If dropped in the same column, just reorder
    //     if (sourceStageName === targetStageName) {
    //         const targetColumn = previousColumns.find(col => col.title === targetStageName);
    //         if (targetColumn) {
    //             const orderData = targetColumn.deals.map((d, i) => ({
    //                 id: Number(d.id),
    //                 order: i + 1,
    //             }));

    //             reorderMutation.mutate({
    //                 stageId: targetColumn.id,
    //                 order: orderData
    //             });
    //         }
    //         return;
    //     }

    //     // Optimistic UI update: Move deal to new column
    //     const newColumns = previousColumns.map((col) => {
    //         if (col.title === sourceStageName) {
    //             return {
    //                 ...col,
    //                 deals: col.deals.filter((d) => String(d.id) !== String(dealId)),
    //                 count: col.count - 1,
    //                 totalAmount: col.totalAmount - parseFloat(draggedDeal!.value.replace('$', ''))
    //             };
    //         } else if (col.title === targetStageName) {
    //             return {
    //                 ...col,
    //                 deals: [...col.deals, draggedDeal!],
    //                 count: col.count + 1,
    //                 totalAmount: col.totalAmount + parseFloat(draggedDeal!.value.replace('$', ''))
    //             };
    //         }
    //         return col;
    //     });

    //     setColumns(newColumns);

    //     try {
    //         // Get target stage ID
    //         const targetColumn = newColumns.find(col => col.title === targetStageName);

    //         if (targetColumn) {
    //             // First update the stage
    //             await updateStageMutation.mutateAsync({
    //                 dealId: Number(dealId),
    //                 stageId: targetColumn.id,
    //                 contact_id: draggedDeal?.contact_id,
    //                 opportunity_name: draggedDeal?.opp_name
    //             });

    //             // Then reorder
    //             const orderData = targetColumn.deals.map((d, i) => ({
    //                 id: Number(d.id),
    //                 order: i + 1,
    //             }));

    //             await reorderMutation.mutateAsync({
    //                 stageId: targetColumn.id,
    //                 order: orderData
    //             });
    //         }

    //     } catch (error) {
    //         console.error("Error during drag and drop:", error);
    //         // Revert to previous state on error
    //         setColumns(previousColumns);
    //         // toast.error("Failed to move deal. Changes reverted.", { duration: 3000 });
    //     }
    // };
    const handleDrop = async (e: React.DragEvent, targetStageName: string, dropIndex?: number) => {
        e.preventDefault();
        e.stopPropagation();

        if (dragInProgress === false) return;

        const dealId = e.dataTransfer.getData("dealId");
        if (!dealId) return;

        let sourceStageName: string | null = null;
        let draggedDeal: Deal | null = null;
        let sourceIndex: number = -1;

        const previousColumns = [...columns];

        // Find the source column and deal
        for (const col of previousColumns) {
            const dealIndex = col.deals.findIndex((d) => String(d.id) === String(dealId));
            if (dealIndex !== -1) {
                draggedDeal = col.deals[dealIndex];
                sourceStageName = col.title;
                sourceIndex = dealIndex;
                break;
            }
        }

        if (!draggedDeal || !sourceStageName) {
            console.error("Invalid drag operation");
            return;
        }

        // If dropped in the same column, reorder
        if (sourceStageName === targetStageName) {
            const targetColumn = previousColumns.find(col => col.title === targetStageName);
            if (!targetColumn) return;

            // If no dropIndex provided or same position, do nothing
            if (dropIndex === undefined || dropIndex === sourceIndex) {
                return;
            }

            // Create a new array with reordered deals
            const reorderedDeals = [...targetColumn.deals];
            const [removed] = reorderedDeals.splice(sourceIndex, 1);
            reorderedDeals.splice(dropIndex, 0, removed);

            // Optimistic update
            const newColumns = previousColumns.map((col) => {
                if (col.title === targetStageName) {
                    return {
                        ...col,
                        deals: reorderedDeals
                    };
                }
                return col;
            });

            setColumns(newColumns);

            try {
                // Send reorder request with updated positions
                const orderData = reorderedDeals.map((d, i) => ({
                    id: Number(d.id),
                    order: i + 1,
                }));

                await reorderMutation.mutateAsync({
                    stageId: targetColumn.id,
                    order: orderData
                });
            } catch (error) {
                console.error("Error during reorder:", error);
                // Revert to previous state on error
                setColumns(previousColumns);
            }

            return;
        }

        // Different column - move deal
        const targetColumn = previousColumns.find(col => col.title === targetStageName);
        if (!targetColumn) return;

        // Optimistic UI update: Move deal to new column
        const newColumns = previousColumns.map((col) => {
            if (col.title === sourceStageName) {
                return {
                    ...col,
                    deals: col.deals.filter((d) => String(d.id) !== String(dealId)),
                    count: col.count - 1,
                    totalAmount: col.totalAmount - parseFloat(draggedDeal!.value.replace('$', ''))
                };
            } else if (col.title === targetStageName) {
                const newDeals = [...col.deals];
                // Insert at specific position if dropIndex provided, otherwise append
                if (dropIndex !== undefined) {
                    newDeals.splice(dropIndex, 0, draggedDeal!);
                } else {
                    newDeals.push(draggedDeal!);
                }

                return {
                    ...col,
                    deals: newDeals,
                    count: col.count + 1,
                    totalAmount: col.totalAmount + parseFloat(draggedDeal!.value.replace('$', ''))
                };
            }
            return col;
        });

        setColumns(newColumns);

        try {
            const targetColumnData = newColumns.find(col => col.title === targetStageName);

            if (targetColumnData) {
                // First update the stage
                await updateStageMutation.mutateAsync({
                    dealId: Number(dealId),
                    stageId: targetColumnData.id,
                    contact_id: draggedDeal?.contact_id,
                    opportunity_name: draggedDeal?.opp_name
                });

                // Then reorder in the target column
                const orderData = targetColumnData.deals.map((d, i) => ({
                    id: Number(d.id),
                    order: i + 1,
                }));

                await reorderMutation.mutateAsync({
                    stageId: targetColumnData.id,
                    order: orderData
                });
            }

        } catch (error) {
            // console.error("Error during drag and drop:", error);
            // Revert to previous state on error
            setColumns(previousColumns);
        }
    };

    if (stagesLoading || opportunitiesLoading) {
        return <KanbanBoardSkeleton />;
    }

    return (
        <div>
            {columns.length === 0 ? (
                <div className="flex items-center justify-center h-40">
                    <EmptyCardState
                        imageSrc={showEmptyIconOpportunity}
                        title={t("common.no_data_found")}
                    />
                </div>
            ) : (
                <div className="flex gap-4 p-6 pl-3 overflow-x-auto">
                    {columns.map((col, index) => (
                        <Column
                            key={col.id}
                            column={col}
                            onDrop={(e) => {
                                e.stopPropagation();
                                handleDrop(e, col.title, index);
                            }}
                            onAddOpportunity={() => {
                                setColumnData({ pipeline: col.pipeline, stageId: col.id });
                                setOpenAddDialog(true);
                            }}
                            onLoadMore={() => loadMoreForStage(col.title)}
                        />
                    ))}
                </div>
            )}

            {openAddDialog && columnData && (
                <AddOpportunityDialog
                    pipeline={columnData.pipeline}
                    stageId={columnData.stageId}
                    open={openAddDialog}
                    onOpenChange={setOpenAddDialog}
                    onClose={() => setOpenAddDialog(false)}
                />
            )}

        </div>
    );
}