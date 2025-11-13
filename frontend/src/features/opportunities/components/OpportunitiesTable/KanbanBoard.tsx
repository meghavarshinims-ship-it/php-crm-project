"use client"

import { useEffect, useState } from "react"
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
import { CirclePlus, PhoneIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import EditOpportunities from "../../dialogs/EditOpportunities"
import { useNavigate, useParams } from '@tanstack/react-router'
import { getOpportunityStages, reorderOpportunity, updateOpportunity } from "@/api/Opportunity"
import { toast } from "sonner"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { AddOpportunityDialog } from "./AddOpportunityDialog"
import { EmptyCardState } from "@/features/contacts/components/EmptyCard/EmptyState"
import showEmptyIconOpportunity from "@/assets/Opportunity/tableListEmptyOpportunity.svg"
import { Separator } from "@/components/ui/separator"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"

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
}

// Drag state tracker to prevent race conditions
let dragInProgress = false;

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

        // Set drag data
        e.dataTransfer.setData("dealId", deal.id);
        e.dataTransfer.effectAllowed = "move";

        // Add dragging visual feedback
        if (e.currentTarget instanceof HTMLElement) {
            e.currentTarget.style.opacity = "0.5";
        }
    };

    const handleDragEnd = (e: React.DragEvent) => {
        setIsDragging(false);

        // Reset visual feedback
        if (e.currentTarget instanceof HTMLElement) {
            e.currentTarget.style.opacity = "1";
        }

        // Reset drag state after a small delay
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
                            <p className="font-medium text-lg capitalize max-w-[250px] truncate">{deal.opp_name}</p>
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={BusinessName} alt="" />
                            <p className="text-xs text-gray-500">
                                {deal?.business ? "Business Name: " : "Name: "}
                                <span className="text-black font-semibold">
                                    {deal?.business || deal?.name}
                                </span>
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={BusinessSource} alt="" />
                            <p className="text-xs text-gray-500">
                                Opportunity Source: <span className="text-black font-semibold">{deal.source}</span>
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={OpportunityAmount} alt="amt" />
                            <p className="text-xs text-gray-500">
                                Opportunity Amount: <span className="font-semibold text-black">{deal.value}</span>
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
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e)=>{
                                                e.stopPropagation();
                                                setEditOpportunityActiveTab("calls");
                                                handleClick(e)
                                            }}>
                                                <PhoneIcon className="w-3 h-3" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Call</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e)=>{
                                                e.stopPropagation();
                                                setEditOpportunityActiveTab("text");
                                                handleClick(e)
                                            }}>
                                                <img src={MessageSquareMoreIcon} className="w-3 h-3" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Message</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e)=>{
                                                e.stopPropagation();
                                                setEditOpportunityActiveTab("email");
                                                handleClick(e)
                                            }}>
                                                <img src={EmailIcon} alt="" className="text-black w-4 h-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Email</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e)=>{
                                                e.stopPropagation();
                                                setEditOpportunityActiveTab("notes");
                                                handleClick(e)
                                            }}>
                                                <img src={NotesIcon} alt="" className="text-black w-4 h-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Notes</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e)=>{
                                                e.stopPropagation();
                                                setEditOpportunityActiveTab("tasks");
                                                handleClick(e)
                                            }}>
                                                <img src={TaskIcon} alt="" className="text-black w-4 h-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Task</p>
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

function Column({
    column,
    onDrop,
    onAddOpportunity
}: {
    column: Column
    onDrop: (e: React.DragEvent, columnId: string) => void
    onAddOpportunity: () => void
}) {
    const [isOver, setIsOver] = useState(false);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setIsOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        // Only set to false if we're leaving the column itself, not a child
        if (e.currentTarget === e.target) {
            setIsOver(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsOver(false);
        onDrop(e, column.id);
    };

    return (
        <Card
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
                                            <span className="text-black font-semibold">{column.totalAmount}</span>
                                        </p>
                                        <span className="text-[#64748B]">{column.deals.length} Leads</span>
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
                {column.deals.length === 0 ? (
                    <div className="text-sm text-gray-400 text-center py-8">
                        Drop deals here
                    </div>
                ) : (
                    column.deals.map((deal) => (
                        <DraggableCard key={deal.id} deal={deal} />
                    ))
                )}
            </div>
        </Card>
    )
}

function mapApiDataToColumns(
    apiData: any[],
    stages: { value: number; id: number; name: string }[],
    pipeline_id: string
): Column[] {
    const stageColors: string[] = [
        "bg-blue-500",
        "bg-yellow-500",
        "bg-red-800",
        "bg-green-500",
        "bg-gray-400",
    ];

    // Create stageMap from stages API
    const stageMap: { [key: string]: Column } = {};
    stages.forEach((stage) => {
        stageMap[stage.name] = {
            id: String(stage.id),
            title: stage.name,
            color: stageColors[stage.id % 5],
            deals: [],
            pipeline: { id: 0, name: "", stages: [] },
            totalAmount: stage.value
        };
    });

    // Filter apiData by pipeline_id and fill deals into stageMap
    apiData
        .filter((item) => String(item.pipline_id) === pipeline_id)
        .forEach((item) => {
            const stageName = item.opportunityStage?.name || "Unknown";
            const statusName = item.opportunityStatus?.status || "Open";

            const normalizedStatus =
                statusName.toLowerCase().includes("abandon")
                    ? "Abandon"
                    : statusName.toLowerCase().includes("lost")
                        ? "Lost"
                        : statusName.toLowerCase().includes("won")
                            ? "Won"
                            : "Open";

            const deal: any = {
                id: String(item.id),
                opp_name: `${item.opportunity_name || ""}`.trim(),
                ...(item.business_name?.trim()
                    ? { business: item.business_name?.trim() }
                    : {
                        name: `${item.contact?.first_name || ""} ${item.contact?.last_name || ""}`.trim(),
                    }),
                value: `$${item.opportunity_value || "0.00"}`,
                owner: {
                    name: `${item.owner?.first_name || ""} ${item.owner?.last_name || ""}`.trim(),
                    avatar: item.owner?.profile_picture || "",
                    fallback: (item.owner?.first_name?.[0] || "U").toUpperCase(),
                },
                status: normalizedStatus as "Open" | "Lost" | "Abandon" | "Won",
                avatar: "",
                contact_id: item.contact_id,
                source: item.opportunity_source,
            };

            if (!stageMap[stageName]) {
                stageMap[stageName] = {
                    id: String(item.opportunityStage?.id || -1),
                    title: stageName,
                    color: stageColors[(item.opportunityStage?.id || 0) % 5],
                    deals: [],
                    pipeline: { id: 0, name: "", stages: [] },
                    totalAmount: 0
                };
            }

            stageMap[stageName].deals.push(deal);
            stageMap[stageName].pipeline = item?.pipline;
        });

    return stages.map(stage => stageMap[stage.name]).filter(Boolean);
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
export default function KanbanBoard({ data }: any) {
    const [loading, setLoading] = useState(true);
    const [openEditDialog, setOpenEditDialog] = useState(false);
    const [columns, setColumns] = useState<Column[]>([]);
    const [allStages, setAllStages] = useState<{ id: number; name: string }[]>([]);
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline);
    const [openAddDialog, setOpenAddDialog] = useState<boolean>(false);
    const [columnData, setColumnData] = useState<any>(null);

    const queryClient = useQueryClient();

    // Mutation for reordering deals
    const reorderMutation = useMutation({
        mutationFn: async ({ stageId, order }: { stageId: string; order: any[] }) => {
            return await reorderOpportunity({
                opportunity_stage_id: stageId,
                order: order
            });
        },
        onSuccess: () => {
            // Invalidate opportunities query to refetch data
            queryClient.invalidateQueries({ queryKey: ['opportunities'] });
        },
        onError: (error) => {
            console.error("Reorder error:", error);
            toast.error("Failed to reorder deals", { duration: 3000 });
        }
    });

    // Mutation for updating opportunity stage
    const updateStageMutation = useMutation({
        mutationFn: async ({ dealId, stageId, dealData }: {
            dealId: number;
            stageId: string;
            dealData: any
        }) => {
            const properData = structuredClone(dealData);
            properData.opportunity_stage_id = stageId;
            properData["_method"] = "PUT";
            delete properData.tags;
            properData.followers = dealData.followers?.map((f: any) => f.id) || [];

            if (properData.attachments?.length > 0) {
                delete properData.attachments;
            }

            return await updateOpportunity(dealId, properData);
        },
        onSuccess: (_, variables) => {
            const stageName = allStages.find((s) => String(s.id) === String(variables.stageId))?.name;
            toast.success(`Successfully moved to ${stageName}`, { duration: 3000 });

            // Invalidate opportunities query to refetch data
            queryClient.invalidateQueries({ queryKey: ['opportunities'] });
        },
        onError: (error) => {
            console.error("Update stage error:", error);
            toast.error("Failed to update opportunity stage", { duration: 3000 });
        }
    });

    // Fetch stages on mount and when dependencies change
    useEffect(() => {
        const fetchAllStages = async () => {
            try {
                if (selectedPipeline) {
                    const response = await getOpportunityStages(selectedPipeline);
                    setAllStages(response);

                    if (data) {
                        const mappedColumns = mapApiDataToColumns(data, response, selectedPipeline);
                        const responseIds = response.map((r: any) => r.id);
                        const filteredColumns = mappedColumns.filter((col) =>
                            responseIds.includes(Number(col.id))
                        );
                        setColumns(filteredColumns);
                    }
                }
            } catch (error) {
                console.error("Error fetching stages:", error);
                toast.error("Failed to load stages", { duration: 3000 });
            } finally {
                setLoading(false);
            }
        };

        fetchAllStages();
    }, [data, selectedPipeline]);

    // Refresh when opportunities change
    useEffect(() => {
        const fetchAllStages = async () => {
            try {
                if (selectedPipeline && data) {
                    const response = await getOpportunityStages(selectedPipeline);
                    setAllStages(response);
                    const mappedColumns = mapApiDataToColumns(data, response, selectedPipeline);
                    setColumns(mappedColumns);
                }
            } catch (error) {
                console.error("Error fetching stages:", error);
            }
        };

        // Only run if data changes (happens after invalidateQueries)
        if (data) {
            fetchAllStages();
        }
    }, [data, selectedPipeline]);

    const handleDrop = async (e: React.DragEvent, targetColumnId: string) => {
        e.preventDefault();

        // Prevent multiple simultaneous drops
        if (dragInProgress === false) return;

        const dealId = e.dataTransfer.getData("dealId");
        if (!dealId) return;

        let sourceColumnId: string | null = null;
        let draggedDeal: Deal | null = null;
        let sourceColumn: Column | null = null;
        let targetColumn: Column | null = null;

        // Find source and target columns, and the dragged deal
        const previousColumns = [...columns];

        for (const col of previousColumns) {
            const dealIndex = col.deals.findIndex((d) => String(d.id) === String(dealId));
            if (dealIndex !== -1) {
                draggedDeal = col.deals[dealIndex];
                sourceColumnId = col.id;
                sourceColumn = col;
                break;
            }
        }

        targetColumn = previousColumns.find((col) => col.id === targetColumnId) || null;

        if (!draggedDeal || !sourceColumn || !targetColumn) {
            console.error("Invalid drag operation");
            return;
        }

        // If dropped in the same column, just reorder
        if (sourceColumnId === targetColumnId) {
            const newColumns = previousColumns.map((col) => {
                if (col.id === targetColumnId) {
                    return { ...col, deals: [...col.deals] };
                }
                return col;
            });

            setColumns(newColumns);

            // Update order in backend
            const targetCol = newColumns.find((col) => col.id === targetColumnId);
            if (targetCol) {
                const orderData = targetCol.deals.map((d, i) => ({
                    id: Number(d.id),
                    order: i + 1,
                }));

                reorderMutation.mutate({
                    stageId: targetColumnId,
                    order: orderData
                });
            }

            return;
        }

        // Optimistic UI update: Move deal to new column
        const newColumns = previousColumns.map((col) => {
            if (col.id === sourceColumnId) {
                // Remove from source
                return {
                    ...col,
                    deals: col.deals.filter((d) => String(d.id) !== String(dealId))
                };
            } else if (col.id === targetColumnId) {
                // Add to target
                return {
                    ...col,
                    deals: [...col.deals, draggedDeal!]
                };
            }
            return col;
        });

        setColumns(newColumns);

        // Perform API calls sequentially
        try {
            // 1. Reorder in the new column
            const updatedTargetCol = newColumns.find((col) => col.id === targetColumnId);
            if (updatedTargetCol) {
                const orderData = updatedTargetCol.deals.map((d, i) => ({
                    id: Number(d.id),
                    order: i + 1,
                }));

                await reorderMutation.mutateAsync({
                    stageId: targetColumnId,
                    order: orderData
                });
            }

            // 2. Update the opportunity's stage
            const draggedOppData = data.find((e: any) => String(e.id) === String(dealId));
            if (draggedOppData) {
                await updateStageMutation.mutateAsync({
                    dealId: Number(dealId),
                    stageId: targetColumnId,
                    dealData: draggedOppData
                });
            }

        } catch (error) {
            // Rollback on error
            console.error("Error during drag and drop:", error);
            setColumns(previousColumns);
            toast.error("Failed to move deal. Changes reverted.", { duration: 3000 });
        }
    };

    if (loading) {
        return <KanbanBoardSkeleton />;
    }

    return (
        <div>
            {columns.length === 0 ? (
                <div className="flex items-center justify-center h-40">
                    <EmptyCardState
                        imageSrc={showEmptyIconOpportunity}
                        title="No Deals Found"
                    />
                </div>
            ) : (
                <div className="flex gap-4 p-6 pl-3 overflow-x-auto">
                    {columns.map((col) => (
                        <Column
                            key={col.id}
                            column={col}
                            onDrop={handleDrop}
                            onAddOpportunity={() => {
                                setColumnData({ pipeline: col.pipeline, stageId: col.id });
                                setOpenAddDialog(true);
                            }}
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

            <EditOpportunities open={openEditDialog} setOpen={setOpenEditDialog} />
        </div>
    );
}