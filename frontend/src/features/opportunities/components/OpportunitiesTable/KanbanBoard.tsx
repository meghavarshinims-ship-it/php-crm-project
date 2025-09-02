"use client"

import { useEffect, useState } from "react"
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
            className="min-w-[340px] p-3 bg-white shadow-none rounded-2xl h-fit overflow-y-auto max-h-[75vh]"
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
            <div className="flex flex-col gap-3 mt-3">
                {column.deals.map((deal) => (
                    <DraggableCard key={deal.id} deal={deal} setOpenEditDialog={setOpenEditDialog} />
                ))}
            </div>
        </Card>
    )
}

// Main Board
export default function KanbanBoard({ type, data }: any) {
    console.log(data)
    function mapApiDataToColumns(apiData: any[]): Column[] {
        const stageMap: { [key: string]: Column } = {}

        const stageColors: Record<string, string> = {
            "Introduction": "bg-blue-500",
            "Demo": "bg-yellow-500",
            "Proposal Sent": "bg-red-800",
            "Deal": "bg-green-500",
            // fallback color
            "default": "bg-gray-400",
        }

        apiData.forEach((item) => {
            const stageName = item.opportunityStage?.name || "Unknown"
            const statusName = item.opportunityStatus?.status || "Open"

            // Convert status to match the allowed enum values
            const normalizedStatus = (statusName.toLowerCase().includes("abandon"))
                ? "Abandon"
                : (statusName.toLowerCase().includes("lost"))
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

            // Group deals by stage name
            if (!stageMap[stageName]) {
                stageMap[stageName] = {
                    id: stageName.toLowerCase().replace(/\s+/g, "-"),
                    title: stageName,
                    color: stageColors[stageName] || stageColors["default"],
                    deals: [],
                }
            }

            stageMap[stageName].deals.push(deal)
        })

        return Object.values(stageMap)
    }

    useEffect(() => {
        if (data) {
            const mappedColumns = mapApiDataToColumns(data)
            setColumns(mappedColumns)
            console.log("data", data);
        }
    }, [data])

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
        },
        {
            id: "demo",
            title: "Demo",
            color: "bg-yellow-500",
            deals: [
                {
                    id: "3",
                    name: "Lincoln Dias",
                    business: "CRM",
                    value: "$236",
                    owner: { name: "Dakota Garcia", avatar: "", fallback: "D" },
                    status: "Abandon",
                    avatar: "",
                },
            ],
        },
        {
            id: "proposal",
            title: "Proposal Sent",
            color: "bg-red-800",
            deals: [
                {
                    id: "4",
                    name: "Abram Ekstrom",
                    business: "Finance",
                    value: "$575",
                    owner: { name: "Toby King", avatar: "", fallback: "T" },
                    status: "Open",
                    avatar: "",
                },
                {
                    id: "5",
                    name: "Lincoln Dias",
                    business: "CRM",
                    value: "$236",
                    owner: { name: "Dakota Garcia", avatar: "", fallback: "D" },
                    status: "Lost",
                    avatar: "",
                },
            ],
        },
        {
            id: "Deal",
            title: "Deal",
            color: "bg-green-500",
            deals: [
                {
                    id: "6",
                    name: "Abram Ekstrom",
                    business: "Finance",
                    value: "$575",
                    owner: { name: "Toby King", avatar: "", fallback: "T" },
                    status: "Open",
                    avatar: "",
                },
                {
                    id: "7",
                    name: "Lincoln Dias",
                    business: "CRM",
                    value: "$236",
                    owner: { name: "Dakota Garcia", avatar: "", fallback: "D" },
                    status: "Lost",
                    avatar: "",
                },
            ],
        },
    ])

    const handleDrop = (e: React.DragEvent, targetColumnId: string) => {
        const dealId = e.dataTransfer.getData("dealId")
        if (!dealId) return

        setColumns((prevCols) => {
            const newCols = prevCols.map((col) => ({ ...col, deals: [...col.deals] }))

            let draggedDeal: Deal | null = null
            for (const col of newCols) {
                const idx = col.deals.findIndex((d) => d.id === dealId)
                if (idx !== -1) {
                    draggedDeal = col.deals[idx]
                    col.deals.splice(idx, 1)
                    break
                }
            }

            if (draggedDeal) {
                const targetCol = newCols.find((col) => col.id === targetColumnId)
                targetCol?.deals.push(draggedDeal)
            }

            return newCols
        })
    }

    return (
        <div>
            <TableToolbar selectedRowsData={{}} type={type} opportunitiesData={data} pipelineData={data} />
            <div className="flex gap-4 p-6 overflow-x-auto">
                {columns.map((col) => (
                    <Column key={col.id} column={col} onDrop={handleDrop} setOpenEditDialog={setOpenEditDialog} />
                ))}
            </div>
            <EditOpportunities open={openEditDialog} setOpen={setOpenEditDialog} />
        </div>
    )
}
