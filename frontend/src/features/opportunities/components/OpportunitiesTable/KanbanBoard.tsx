"use client"

import { useState } from "react"
import {
    DndContext,
    closestCenter,
    DragEndEvent,
} from "@dnd-kit/core"
import {
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import addColumnCardIcon from "@/assets/addColumnCardIcon.svg"
import notesIcon from "@/assets/notesIcon.svg"
import taskIcon from "@/assets/taskIcon.svg"
import { Mail, MessageSquareMore, PhoneIcon } from "lucide-react"
import TableToolbar from "./TableToolbar"


type Deal = {
    id: string
    name: string
    business: string
    value: string
    owner: { name: string; avatar: string; fallback: string }
    status: "Open" | "Lost" | "Abandon"
}

type Column = {
    id: string
    title: string
    color: string
    deals: Deal[]
}

function SortableCard({ deal }: { deal: Deal }) {
    const { attributes, listeners, setNodeRef, transform, transition } =
        useSortable({ id: deal.id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    }

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            <Card className="p-3 mb-3 shadow-none rounded-xl border-[1.5px]">
                <div className="flex justify-between items-start">
                    <div className="flex flex-col gap-3">
                        <p className="font-medium">{deal.name}</p>
                        <p className="text-xs text-gray-500">
                            Business Name: <span className="text-black font-semibold">{deal.business}</span>
                        </p>
                        <p className="text-xs text-gray-500">
                            Value: <span className="font-semibold text-black">{deal.value}</span>
                        </p>
                        <div className="flex items-center gap-2">
                            <p className="text-xs text-gray-500">Owner: </p>
                            <div className="flex items-center mt-1 gap-2">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={deal.owner.avatar} />
                                    <AvatarFallback>{deal.owner.fallback}</AvatarFallback>
                                </Avatar>
                                <span className="text-xs font-semibold text-black">
                                    {deal.owner.name}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <PhoneIcon className="w-5 h-5" />
                            <MessageSquareMore className="w-5 h-5" />
                            <Mail className="w-5 h-5" />
                            <img src={notesIcon} alt="" className="text-black w-5 h-5" />
                            <img src={taskIcon} alt="" className="text-black w-5 h-5" />
                        </div>
                    </div>
                    <Badge
                        className={cn(
                            "rounded-full text-[10px] px-2 py-0.5",
                            deal.status === "Open" && "bg-blue-100 text-blue-700",
                            deal.status === "Lost" && "bg-red-100 text-red-700",
                            deal.status === "Abandon" && "bg-yellow-100 text-yellow-700"
                        )}
                    >
                        {deal.status}
                    </Badge>
                </div>
            </Card>
        </div>
    )
}

function Column({ column }: { column: Column }) {
    return (
        <Card className="w-72 p-3 bg-white shadow-none rounded-2xl h-fit overflow-y-auto max-h-[75vh]">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 w-full">
                    <span
                        className={cn("h-2 w-2 rounded-full", column.color)}
                    ></span>
                    <div className="flex items-center justify-between w-full">
                        <h3 className="text-sm font-semibold">
                            {column.title} <span className="text-gray-400">({column.deals.length})</span>
                        </h3>
                        <img src={addColumnCardIcon} className="h-5 w-5 cursor-pointer hover:scale-110" />
                    </div>
                </div>
            </div>
            <SortableContext
                items={column.deals.map((d) => d.id)}
                strategy={verticalListSortingStrategy}
            >
                {column.deals.map((deal) => (
                    <SortableCard key={deal.id} deal={deal} />
                ))}
            </SortableContext>
        </Card>
    )
}

// Main Board
export default function KanbanBoard({ type, data }: any) {
    console.log("data", data)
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
                },
                {
                    id: "2",
                    name: "Abram Ekstrom",
                    business: "Finance",
                    value: "$575",
                    owner: { name: "Toby King", avatar: "", fallback: "T" },
                    status: "Open",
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
                },
                {
                    id: "5",
                    name: "Lincoln Dias",
                    business: "CRM",
                    value: "$236",
                    owner: { name: "Dakota Garcia", avatar: "", fallback: "D" },
                    status: "Lost",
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
                },
                {
                    id: "7",
                    name: "Lincoln Dias",
                    business: "CRM",
                    value: "$236",
                    owner: { name: "Dakota Garcia", avatar: "", fallback: "D" },
                    status: "Lost",
                },
            ],
        },
    ])
    //  const [selectedRows, setSelectedRows] = useState({})
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event
        if (!over) return

        if (active.id !== over.id) {
            setColumns((prev) => {
                const newCols = [...prev]
                let activeDeal
                for (const col of newCols) {
                    const idx = col.deals.findIndex((d) => d.id === active.id)
                    if (idx !== -1) {
                        activeDeal = col.deals[idx]
                        col.deals.splice(idx, 1)
                        break
                    }
                }

                for (const col of newCols) {
                    const idx = col.deals.findIndex((d) => d.id === over.id)
                    if (idx !== -1 && activeDeal) {
                        col.deals.splice(idx, 0, activeDeal)
                        break
                    }
                }

                return newCols
            })
        }
    }

    return (
        <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <TableToolbar selectedRowsData={{}} type={type} />
            <div className="flex gap-4 p-6 overflow-x-auto">
                {columns.map((col) => (
                    <Column key={col.id} column={col} />
                ))}
            </div>
        </DndContext>
    )
}
