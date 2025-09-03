"use client"

import { useEffect, useMemo, useState } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import addColumnCardIcon from "@/assets/addColumnCardIcon.svg"
import notesIcon from "@/assets/notesIcon.svg"
import taskIcon from "@/assets/taskIcon.svg"
import { Mail, MessageSquareMore, PhoneIcon } from "lucide-react"
import TableToolbar from "./TableToolbar"
import { Button } from "@/components/ui/button"
import EditOpportunities from "../../dialogs/EditOpportunities"
import { useParams, useRouter } from '@tanstack/react-router'
import { getOpportunityStages, getPipelinesById, reorderOpportunity, updateOpportunity } from "@/api/Opportunity"
import { toast } from "sonner"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import CommonLoader from "@/components/common-table/commonLoader/CommonLoader"


type Deal = {
    id: string
    name: string
    business: string
    value: string
    owner: { name: string; avatar: string; fallback: string }
    status: "Open" | "Lost" | "Abandon"
    avatar: string
}

type Column = {
    id: string
    title: string
    color: string
    deals: Deal[]
}

function DraggableCard({ deal, setOpenEditDialog }: { deal: Deal; setOpenEditDialog: any }) {
    const router = useRouter();
    const { identifier } = useParams({ strict: false });
    return (
        <div
            draggable
            onClick={(e) => {
                e.stopPropagation()
                router.history.replace(`/${identifier}/opportunities?id=${deal.id}`);
                setOpenEditDialog(true)
            }}
            onDragStart={(e) => {
                e.dataTransfer.setData("dealId", deal.id)
            }}
            className="transition-transform duration-200 ease-in-out"
        >
            <Card className="p-2 shadow-none rounded-xl border-[1.5px] hover:border-[#5D5BD4] w-[308px]">
                <div className="relative p-3 bg-white">
                    {/* Status Badge */}
                    <Badge
                        className={cn(
                            "absolute top-2 right-2 rounded-full text-[10px] px-2 py-0.5",
                            deal.status === "Open" && "bg-blue-100 text-blue-700",
                            deal.status === "Lost" && "bg-red-100 text-red-700",
                            deal.status === "Abandon" && "bg-yellow-100 text-yellow-700"
                        )}
                    >
                        {deal.status}
                    </Badge>

                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                                <AvatarImage src={deal.avatar} />
                                <AvatarFallback>{deal.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <p className="font-medium">{deal.name}</p>
                        </div>

                        <p className="text-xs text-gray-500">
                            Business Name: <span className="text-black font-semibold">{deal.business}</span>
                        </p>

                        <p className="text-xs text-gray-500">
                            Value: <span className="font-semibold text-black">{deal.value}</span>
                        </p>

                        <div className="flex items-center gap-2">
                            <p className="text-xs text-gray-500">Owner:</p>
                            <div className="flex items-center mt-1 gap-2">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={deal.owner.avatar} />
                                    <AvatarFallback>{deal.owner.fallback}</AvatarFallback>
                                </Avatar>
                                <span className="text-xs font-semibold text-black">{deal.owner.name}</span>
                            </div>
                        </div>

                        {/* Icons */}
                        <div className="flex items-center gap-4">
                            <Button variant="ghost" className="h-6 w-6 p-0">
                                <PhoneIcon className="w-5 h-5" />
                            </Button>
                            <Button variant="ghost" className="h-6 w-6 p-0">
                                <MessageSquareMore className="w-5 h-5" />
                            </Button>
                            <Button variant="ghost" className="h-6 w-6 p-0">
                                <Mail className="w-5 h-5" />
                            </Button>
                            <Button variant="ghost" className="h-6 w-6 p-0">
                                <img src={notesIcon} alt="" className="text-black w-4 h-4" />
                            </Button>
                            <Button variant="ghost" className="h-6 w-6 p-0">
                                <img src={taskIcon} alt="" className="text-black w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    )
}

function Column({ column, onDrop, setOpenEditDialog }: { column: Column; onDrop: any; setOpenEditDialog: any }) {
    return (
        <Card
            className="min-w-[340px] p-3 bg-white shadow-none rounded-2xl min-h-72 h-fit overflow-y-auto max-h-[75vh]"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => onDrop(e, column.id)}
        >
            {/* Header */}
            <div className="flex items-center justify-between sticky top-0 z-10 bg-white">
                <div className="flex items-center gap-2 w-full">
                    <span className={cn("h-2 w-2 rounded-full", column.color)}></span>
                    <div className="flex items-center justify-between w-full">
                        <h3 className="text-sm font-semibold">
                            {column.title} <span className="text-gray-400">({column.deals.length})</span>
                        </h3>
                        <img src={addColumnCardIcon} className="h-5 w-5 cursor-pointer hover:scale-110" />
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

function mapApiDataToColumns(apiData: any[], stages: { id: number; name: string }[]): Column[] {
    const stageColors: Record<string, string> = {
        "Introduction": "bg-blue-500",
        "Demo": "bg-yellow-500",
        "Proposal Sent": "bg-red-800",
        "Deal": "bg-green-500",
        "default": "bg-gray-400",
    }

    // Step 1: Create stageMap from stages API
    const stageMap: { [key: string]: Column } = {}
    stages.forEach((stage) => {
        stageMap[stage.name] = {
            id: String(stage.id),
            title: stage.name,
            color: stageColors[stage.name] || stageColors["default"],
            deals: [],
        }
    })

    // Step 2: Fill deals into stageMap
    apiData.forEach((item) => {
        const stageName = item.opportunityStage?.name || "Unknown"
        const statusName = item.opportunityStatus?.status || "Open"

        const normalizedStatus =
            statusName.toLowerCase().includes("abandon")
                ? "Abandon"
                : statusName.toLowerCase().includes("lost")
                    ? "Lost"
                    : "Open"

        const deal: Deal = {
            id: String(item.id),
            name: `${item.contact?.first_name || ""} ${item.contact?.last_name || ""}`.trim(),
            business: item.business_name || item.contact?.business_name || "Unknown",
            value: `$${item.opportunity_value || "0.00"}`,
            owner: {
                name: `${item.owner?.first_name || ""} ${item.owner?.last_name || ""}`.trim(),
                avatar: item.owner?.profile_picture || "",
                fallback: (item.owner?.first_name?.[0] || "U").toUpperCase(),
            },
            status: normalizedStatus as "Open" | "Lost" | "Abandon",
            avatar: "", // use contact profile if available
        }

        // Add deal only if stage exists, else create fallback "Unknown"
        if (!stageMap[stageName]) {
            stageMap[stageName] = {
                id: item.opportunityStage?.id || -1,
                title: stageName,
                color: stageColors["default"],
                deals: [],
            }
        }

        stageMap[stageName].deals.push(deal)
    })

    // Step 3: Return all stages in order
    return Object.values(stageMap)
}
// Main Board
export default function KanbanBoard({ type, data, pipelineData, opportunitiesData }: any) {
    const [loading, setLoading] = useState(true)
    const [openEditDialog, setOpenEditDialog] = useState(false)
    const [columns, setColumns] = useState<Column[]>([
        {
            id: "introduction",
            title: "Introduction",
            color: "bg-blue-500",
            deals: [
                {
                    id: "1",
                    name: "Lincoln Dias",
                    business: "CRM",
                    value: "$236",
                    owner: { name: "Dakota Garcia", avatar: "", fallback: "D" },
                    status: "Open",
                    avatar: "",
                },
                {
                    id: "2",
                    name: "Abram Ekstrom",
                    business: "Finance",
                    value: "$575",
                    owner: { name: "Toby King", avatar: "", fallback: "T" },
                    status: "Open",
                    avatar: "",
                },
            ],
        }
    ])
    const [allStages, setAllStages] = useState<{ id: number; name: string }[]>([])
    const setIsAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.setIsAnyThingChangedInOpportunities)
    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline)

    useEffect(() => {
        const fetchAllStages = async () => {
            try {
                const response = await getOpportunityStages(pipelineData.id);
                setAllStages(response)
                if (data) {
                    const mappedColumns = mapApiDataToColumns(data, response)
                    setColumns(mappedColumns)
                }
            } catch (error) {
                console.error("Error fetching stages:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchAllStages()
    }, [data])

    useMemo(() => {
        const fetchAllStages = async () => {
            try {
                const response = await getPipelinesById(selectedPipeline);
                setAllStages(response)
                if (data) {
                    const mappedColumns = mapApiDataToColumns(data, response)
                    setColumns(mappedColumns)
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
        return <CommonLoader message="Loading..." />
    }

    // const handleDrop = (e: React.DragEvent, targetColumnId: string) => {
    //     const dealId = e.dataTransfer.getData("dealId");
    //     if (!dealId) return;

    //     setColumns((prevCols) => {
    //         const newCols = prevCols.map((col) => ({ ...col, deals: [...col.deals] }));

    //         let draggedDeal: Deal | null = null;
    //         for (const col of newCols) {
    //             const idx = col.deals.findIndex((d) => d.id === dealId);
    //             if (idx !== -1) {
    //                 draggedDeal = col.deals[idx];
    //                 col.deals.splice(idx, 1);
    //                 break;
    //             }
    //         }

    //         if (draggedDeal) {
    //             const targetCol = newCols.find((col) => col.id === targetColumnId);
    //             targetCol?.deals.push(draggedDeal);

    //             if (targetCol) {
    //                 const request = {
    //                     opportunity_stage_id: targetCol.id,
    //                     order: targetCol.deals.map((d, i) => ({ id: Number(d.id), order: i + 1 })),
    //                 }
    //                 reorderOpportunity(request).then(() => {
    //                     toast.success('Reordered successfully', { duration: 3000 })
    //                     const draggedOppData = data.find((e: any) => String(e.id) === dealId)
    //                     if (draggedOppData) {
    //                         let properData = structuredClone(draggedOppData)
    //                         properData.opportunity_stage_id = targetCol.id
    //                         properData['_method'] = 'PUT'
    //                         const stageName = allStages.find((s) => String(s.id) === targetCol.id)?.name
    //                         updateOpportunity(Number(dealId), properData).then(() => {
    //                             toast.success(`Successfully Moved to ${stageName}`, { duration: 3000 })
    //                             setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities)
    //                         }).catch(() => {
    //                             toast.error(`Failed to move to ${stageName}`, { duration: 3000 })
    //                         })
    //                     }

    //                 }).catch(() => {
    //                     toast.error('Failed to reorder', { duration: 3000 })
    //                 });
    //             }
    //         }

    //         return newCols;
    //     });
    // };
    const handleDrop = (e: React.DragEvent, targetColumnId: string) => {
        const dealId = e.dataTransfer.getData("dealId");
        if (!dealId) return;

        setColumns((prevCols) => {
            const newCols = prevCols.map((col) => ({ ...col, deals: [...col.deals] }));

            let draggedDeal: Deal | null = null;
            let sourceColumnId: string | null = null;

            // Find the source column and remove the dragged deal
            for (const col of newCols) {
                const idx = col.deals.findIndex((d) => d.id === dealId);
                if (idx !== -1) {
                    draggedDeal = col.deals[idx];
                    sourceColumnId = col.id;
                    col.deals.splice(idx, 1);
                    break;
                }
            }

            const targetCol = newCols.find((col) => col.id === targetColumnId);
            targetCol?.deals.push(draggedDeal as Deal);

            if (targetCol) {
                const request = {
                    opportunity_stage_id: targetCol.id,
                    order: targetCol.deals.map((d, i) => ({ id: Number(d.id), order: i + 1 })),
                };

                reorderOpportunity(request)
                    .then(() => {
                        toast.success("Reordered successfully", { duration: 3000 });

                        const draggedOppData = data.find((e: any) => String(e.id) === dealId);
                        if (draggedOppData) {
                            let properData = structuredClone(draggedOppData);
                            properData.opportunity_stage_id = targetCol.id;
                            properData["_method"] = "PUT";
                            delete properData.tags

                            const stageName = allStages.find((s) => String(s.id) === targetCol.id)?.name;
                            if (!draggedDeal || sourceColumnId === targetColumnId) {
                                return newCols
                            }
                            updateOpportunity(Number(dealId), properData)
                                .then(() => {
                                    toast.success(`Successfully Moved to ${stageName}`, { duration: 3000 });
                                    setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities);
                                })
                                .catch(() => {
                                    toast.error(`Failed to move to ${stageName}`, { duration: 3000 });
                                });

                        }
                    })
                    .catch(() => {
                        toast.error("Failed to reorder", { duration: 3000 });
                    });
            }

            return newCols;
        });
    };

    return (
        <div>
            <TableToolbar selectedRowsData={{}} type={type} opportunitiesData={opportunitiesData} pipelineData={pipelineData} />
            <div className="flex gap-4 p-6 overflow-x-auto">
                {columns.map((col) => (
                    <Column key={col.id} column={col} onDrop={handleDrop} setOpenEditDialog={setOpenEditDialog} />
                ))}
            </div>
            <EditOpportunities open={openEditDialog} setOpen={setOpenEditDialog} />
        </div>
    )
}
