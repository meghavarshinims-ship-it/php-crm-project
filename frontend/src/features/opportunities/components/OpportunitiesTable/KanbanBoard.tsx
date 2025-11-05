"use client"

import { useEffect, useMemo, useState } from "react"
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
// import TableToolbar from "./TableToolbar"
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


type Deal = {
    id: string
    name: string
    opp_name: string
    business: string
    value: string
    owner: { name: string; avatar: string; fallback: string }
    status: "New" | "Lost" | "Abandon" | "Won"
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

function DraggableCard({ deal/*, setOpenEditDialog*/ }: { deal: Deal; setOpenEditDialog: any }) {
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false });
    const colorClasses = [
        'bg-[#027A48] text-white',
        'bg-[#175CD3] text-white',
        'bg-[#C11574] text-white',
    ]
    return (
        <div
            draggable
            onClick={(e) => {
                e.stopPropagation()
                navigate({ to: `/${identifier}/opportunities/edit/opportunity?id=${deal.id}&contact_id=${deal.contact_id}` });
                // setOpenEditDialog(true)
            }}
            onDragStart={(e) => {
                e.dataTransfer.setData("dealId", deal.id)
            }}
            className="transition-transform duration-200 ease-in-out cursor-grab"
        >
            <Card className="shadow-none rounded-xl border-[1.5px] border-[#F4F3FF] hover:border-[#5D5BD4] w-[308px] bg-white py-3">
                <div className="relative px-3 bg-white">
                    {/* Status Badge */}
                    <Badge
                        className={cn(
                            "absolute top-2 right-2 rounded-md text-[10px] px-2 py-1",
                            deal.status === "New" && "bg-blue-100 text-blue-700",
                            deal.status === "Lost" && "bg-red-100 text-red-700",
                            deal.status === "Abandon" && "bg-yellow-100 text-yellow-700",
                            deal.status === "Won" && "bg-green-100 text-green-700"
                        )}
                    >
                        {deal.status}
                    </Badge>

                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                            {/* <Avatar className="h-6 w-6">
                                <AvatarImage src={deal.avatar} />
                                <AvatarFallback className={colorClasses[Math.floor(Math.random() * colorClasses.length)]}>{deal.opp_name.charAt(0)}</AvatarFallback>
                            </Avatar> */}
                            <p className="font-medium text-lg capitalize">{deal.opp_name}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <img src={BusinessName} alt="" />
                            <p className="text-xs text-gray-500">
                                {deal?.business ? "Business Name: " : "Name: "}<span className="text-black font-semibold">{deal?.business || deal?.name}</span>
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


                        {/* <div className="flex items-center gap-2">
                            <p className="text-xs text-gray-500">Owner:</p>
                            <div className="flex items-center mt-1 gap-2">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={deal.owner.avatar} />
                                    <AvatarFallback className={colorClasses[Math.floor(Math.random() * colorClasses.length)]}>{deal.owner.fallback}</AvatarFallback>
                                </Avatar>
                                <span className="text-xs font-semibold text-black">{deal.owner.name}</span>
                            </div>
                        </div> */}
                        <Separator />

                        <div className="flex items-center justify-between">
                            <div className="flex items-center mt-1 gap-3">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={deal.owner.avatar} />
                                    <AvatarFallback className={colorClasses[Math.floor(Math.random() * colorClasses.length)]}>{deal.owner.fallback}</AvatarFallback>
                                </Avatar>
                                {/* <span className="text-xs font-semibold text-black">{deal.owner.name}</span> */}
                            </div>
                            <div className="flex items-center gap-4">
                                <Button variant="ghost" className="h-6 w-6 p-0">
                                    <PhoneIcon className="w-3 h-3" />
                                </Button>
                                <Button variant="ghost" className="h-6 w-6 p-0">
                                    <img src={MessageSquareMoreIcon} className="w-3 h-3" />
                                </Button>
                                <Button variant="ghost" className="h-6 w-6 p-0">
                                    <img src={EmailIcon} alt="" className="text-black w-4 h-4" />
                                </Button>
                                <Button variant="ghost" className="h-6 w-6 p-0">
                                    <img src={NotesIcon} alt="" className="text-black w-4 h-4" />
                                </Button>
                                <Button variant="ghost" className="h-6 w-6 p-0">
                                    <img src={TaskIcon} alt="" className="text-black w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    )
}

function Column({ column, onDrop, setOpenEditDialog, onAddOpportunity }: { column: Column; onDrop: any; setOpenEditDialog: any, onAddOpportunity: any }) {
    return (
        <Card
            className="min-w-[340px] p-2 shadow-sm min-h-[836px] h-fit overflow-y-auto max-h-[75vh] border-none pt-0 bg-[#F9F9FF] rounded-md gap-3"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => onDrop(e, column.id)}
        >
            {/* Header */}
            <div className="flex items-center justify-between sticky top-0 z-10 pt-5 bg-[#F9F9FF]">
                <div className="w-full">
                    {/* <span className={cn("h-2 w-2 rounded-full", column.color)}></span> */}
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
                        <CirclePlus className="h-5 w-5 cursor-pointer hover:scale-110" onClick={() => onAddOpportunity(column.pipeline, column.id)} />
                    </div>
                </div>
            </div>

            {/* Cards */}
            <div className="flex flex-col gap-3 mt-3 justify-center items-center">
                {column.deals.map((deal) => (
                    <DraggableCard key={deal.id} deal={deal} setOpenEditDialog={setOpenEditDialog} />
                ))}
            </div>
        </Card>
    )
}

function mapApiDataToColumns(
    apiData: any[],
    stages: { id: number; name: string }[],
    pipeline_id: string
): Column[] {
    let opportunityTotalAmount = 0;
    const stageColors: string[] = [
        "bg-blue-500",
        "bg-yellow-500",
        "bg-red-800",
        "bg-green-500",
        "bg-gray-400",
    ];

    // Step 1: Create stageMap from stages API
    const stageMap: { [key: string]: Column } = {};
    stages.forEach((stage) => {
        stageMap[stage.name] = {
            id: String(stage.id),
            title: stage.name,
            color: stageColors[stage.id % 5],
            deals: [],
            pipeline: { id: 0, name: "", stages: [] },
            totalAmount: 0
        };
    });

    // Step 2: Filter apiData by pipeline_id and fill deals into stageMap
    apiData
        .filter((item) => String(item.pipline_id) === pipeline_id) // Filter by pipeline_id here
        .forEach((item) => {
            const stageName = item.opportunityStage?.name || "Unknown";
            const statusName = item.opportunityStatus?.status || "New";
            opportunityTotalAmount = opportunityTotalAmount + Number(item.opportunity_value)
            const normalizedStatus =
                statusName.toLowerCase().includes("abandon")
                    ? "Abandon"
                    : statusName.toLowerCase().includes("lost")
                        ? "Lost"
                        : statusName.toLowerCase().includes("won")
                            ? "Won"
                            : "New";

            const deal: any = {
                id: String(item.id),
                opp_name: `${item.opportunity_name || ""}`.trim(),
                ...(item.business_name?.trim()
                    ? { business: item.business_name?.trim() }
                    : {
                        name: `${item.contact?.first_name || ""} ${item.contact?.last_name || ""
                            }`.trim(),
                    }),
                value: `$${item.opportunity_value || "0.00"}`,
                owner: {
                    name: `${item.owner?.first_name || ""} ${item.owner?.last_name || ""
                        }`.trim(),
                    avatar: item.owner?.profile_picture || "",
                    fallback: (item.owner?.first_name?.[0] || "U").toUpperCase(),
                },
                status: normalizedStatus as "Open" | "Lost" | "Abandon",
                avatar: "", // use contact profile if available
                contact_id: item.contact_id,
                source: item.opportunity_source,
            };

            // Add deal only if stage exists, else create fallback "Unknown"
            if (!stageMap[stageName]) {
                stageMap[stageName] = {
                    id: item.opportunityStage?.id || -1,
                    title: stageName,
                    color: stageColors[item.opportunityStage?.id % 5],
                    deals: [],
                    pipeline: { id: 0, name: "", stages: [] },
                    totalAmount: 0
                };
            }

            stageMap[stageName].deals.push(deal);
            stageMap[stageName].pipeline = item?.pipline;
            stageMap[stageName].totalAmount = opportunityTotalAmount;
        });
    // Step 3: Return all stages in order
    // return Object.values(stageMap);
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
                    {/* Column Header */}
                    <div className="flex items-center justify-between sticky top-0 z-10 pt-5 bg-gray-100" />

                    {/* Cards */}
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
    const [loading, setLoading] = useState(true)
    const [openEditDialog, setOpenEditDialog] = useState(false)
    const [columns, setColumns] = useState<Column[]>([])
    const [allStages, setAllStages] = useState<{ id: number; name: string }[]>([])
    const setIsAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.setIsAnyThingChangedInOpportunities)
    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline)
    const [openAddDialog, setOpenAddDialog] = useState<boolean>(false)
    const [columnData, setColumnData] = useState<any>(null)
    useEffect(() => {
        const fetchAllStages = async () => {
            try {
                if (selectedPipeline) {
                    const response = await getOpportunityStages(selectedPipeline);
                    setAllStages(response)
                    if (data) {
                        const mappedColumns = mapApiDataToColumns(data, response, selectedPipeline)
                        const responseIds = response.map((r: any) => r.id);
                        const filteredColumns = mappedColumns.filter((col) =>
                            responseIds.includes(Number(col.id)) // convert to number if needed
                        );
                        setColumns(filteredColumns)
                    }
                }

            } catch (error) {
                console.error("Error fetching stages:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchAllStages()
    }, [data, selectedPipeline])

    useMemo(() => {
        const fetchAllStages = async () => {
            try {
                if (selectedPipeline) {
                    const response = await getOpportunityStages(selectedPipeline);
                    setAllStages(response)
                    if (data) {
                        const mappedColumns = mapApiDataToColumns(data, response, selectedPipeline)

                        setColumns(mappedColumns)
                    }
                }

            } catch (error) {
                console.error("Error fetching stages:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchAllStages()
    }, [isAnyThingChangedInOpportunities])

    if (loading) {
        return <KanbanBoardSkeleton />
    }

    const handleDrop = async (e: React.DragEvent, targetColumnId: string) => {
        const dealId = e.dataTransfer.getData("dealId");
        if (!dealId) return;

        // Prevent duplicate API calls while processing
        if (handleDrop.isProcessing) return;
        handleDrop.isProcessing = true;

        // Temporary local variables (not state) to keep references clean
        let draggedDeal: Deal | null = null;
        let sourceColumnId: string | null = null;
        let updatedColumns: any[] = [];

        setColumns((prevCols) => {
            const newCols = prevCols.map((col) => ({ ...col, deals: [...col.deals] }));

            // find and remove dragged deal
            for (const col of newCols) {
                const idx = col.deals.findIndex((d) => String(d.id) === String(dealId));
                if (idx !== -1) {
                    draggedDeal = col.deals[idx];
                    sourceColumnId = col.id;
                    col.deals.splice(idx, 1);
                    break;
                }
            }

            // push deal to target
            const targetCol = newCols.find((col) => col.id === targetColumnId);
            if (targetCol && draggedDeal) {
                targetCol.deals.push(draggedDeal);
            }

            updatedColumns = newCols;
            return newCols;
        });

        try {
            // Find updated target column
            const targetCol = updatedColumns.find((col) => col.id === targetColumnId);
            if (!targetCol || !draggedDeal) {
                handleDrop.isProcessing = false;
                return;
            }

            // 1️⃣ First API → reorder
            const request = {
                opportunity_stage_id: targetCol.id,
                order: targetCol.deals.map((d: any, i: number) => ({
                    id: Number(d.id),
                    order: i + 1,
                })),
            };

            await reorderOpportunity(request);
            // toast.success("Reordered successfully", { duration: 3000 });

            // 2️⃣ Second API → update if moved to a different stage
            const draggedOppData = data.find((e: any) => String(e.id) === String(dealId));
            if (!draggedOppData) {
                handleDrop.isProcessing = false;
                return;
            }

            const stageName = allStages.find((s) => String(s.id) === String(targetColumnId))?.name;

            if (sourceColumnId === targetColumnId) {
                handleDrop.isProcessing = false;
                return; // same column, no need to update
            }

            const properData = structuredClone(draggedOppData);
            properData.opportunity_stage_id = targetColumnId;
            properData["_method"] = "PUT";
            delete properData.tags;
            properData.followers = draggedOppData.followers.map((f: any) => f.id);

            if (properData.attachments.length > 0) {
                delete properData.attachments;
            }

            await updateOpportunity(Number(dealId), properData);
            toast.success(`Successfully moved to ${stageName}`, { duration: 3000 });

            setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities);
        } catch (err) {
            console.error(err);
            toast.error("Failed to reorder or move deal", { duration: 3000 });
        } finally {
            handleDrop.isProcessing = false;
        }
    };
    handleDrop.isProcessing = false;


    return (
        <div >
            {/* <TableToolbar selectedRowsData={{}} type={type} setViewValue={setViewValue} /> */}
            {columns.length === 0 ? (
                // Show this when no deals found
                <div className="flex items-center justify-center h-40">
                    {/* <p className="text-gray-500">No Deals Found</p> */}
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
                            setOpenEditDialog={setOpenEditDialog}
                            onAddOpportunity={() => {
                                setColumnData({ pipeline: col.pipeline, stageId: col.id })
                                setOpenAddDialog(true)
                            }}
                        />
                    ))}
                    {openAddDialog && (
                        <AddOpportunityDialog
                            pipeline={columnData.pipeline}
                            stageId={columnData.stageId}
                            open={openAddDialog}
                            onOpenChange={setOpenAddDialog}
                            onClose={() => setOpenAddDialog(false)}
                        />
                    )}
                    {/* {columns
                        // .filter(
                        //     col => col.deals?.length > 0 && col.pipeline?.id == selectedPipeline
                        // ) // :small_blue_diamond: filter first
                        .map(col => (
                            <Column
                                key={col.id}
                                column={col}
                                onDrop={handleDrop}
                                setOpenEditDialog={setOpenEditDialog}
                            />
                        ))} */}
                    {/* Jira like scroll need to implement */}
                </div>
            )}

            {/* {columns.length > 0 && columns.some(col => col.deals?.length > 0) && (
    <>
    
    </>
)
} */}

            <EditOpportunities open={openEditDialog} setOpen={setOpenEditDialog} />
        </div>
    )
}


// <div className="fixed right-5 bottom-5 w-[200px] h-[60px] bg-red-900 rounded-lg">
//                         <div className="flex gap-4 overflow-x-auto p-6 pl-4">
//                             {Array.from({ length: 5 }).map((_, colIdx) => (
//                                 <div
//                                     key={colIdx}
//                                     className="p-2 shadow-sm h-fit overflow-y-auto border-none pt-0 bg-gray-100 rounded-md gap-3"
//                                 >
//                                     {/* Column Header */}
//                                     <div className="flex items-center justify-between sticky top-0 z-10 pt-5 bg-gray-100" />

//                                     {/* Cards */}
//                                     <div className="flex flex-col gap-3 mt-3 justify-center items-center">
//                                         {Array.from({ length: 1 }).map((_, i) => (
//                                             <div
//                                                 key={i}
//                                                 className="shadow-none border-[1.5px] border-[#F4F3FF] w-[308px] bg-white py-3 rounded-md h-[191px]"
//                                             />
//                                         ))}
//                                     </div>
//                                 </div>
//                             ))}
//                         </div>
//                     </div>