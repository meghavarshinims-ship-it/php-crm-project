import { useState } from "react"
import {
    Card,
    CardContent,
} from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Edit, MoreVertical, Trash } from "lucide-react"
import TableToolbar from "./contactListTable/TableToolbar"
import nextArrow from "@/assets/nextArrow.svg"
import previousArrow from "@/assets/previousArrow.svg"
import lockIcon from "@/assets/privateLockIcon.svg"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { data } from "./constants/contactDetails" 

export default function ContactListTable() {
    const [selectedRows, setSelectedRows] = useState<{ [key: number]: boolean }>({})
    const [currentPage, setCurrentPage] = useState(1)
    const rowsPerPage = 9 // You can change this

    const totalPages = Math.ceil(data.length / rowsPerPage)

    const paginatedData = data.slice(
        (currentPage - 1) * rowsPerPage,
        currentPage * rowsPerPage
    )

    const pagesToShow = () => {
        const total = totalPages
        const current = currentPage

        if (total <= 5) {
            return Array.from({ length: total }, (_, i) => i + 1)
        }

        const pages: (number | "...")[] = []

        pages.push(1)

        if (current > 3) {
            pages.push("...")
        }

        const middlePages = []

        if (current <= 3) {
            middlePages.push(2, 3, 4)
        } else if (current >= total - 2) {
            middlePages.push(total - 3, total - 2, total - 1)
        } else {
            middlePages.push(current - 1, current, current + 1)
        }

        middlePages.forEach((p) => {
            if (p > 1 && p < total) pages.push(p)
        })

        if (current < total - 2) {
            pages.push("...")
        }

        pages.push(total)

        return pages
    }


    const allSelected = data.length > 0 && data.every(d => selectedRows[d.id])
    // const someSelected = data.some(d => selectedRows[d.id])

    const toggleSelectAll = () => {
        const newState = allSelected
            ? {}
            : Object.fromEntries(data.map(d => [d.id, true]))
        setSelectedRows(newState)
    }

    const toggleRow = (id: number) => {
        setSelectedRows(prev => ({
            ...prev,
            [id]: !prev[id],
        }))
    }

    return (
        <Card className="w-full rounded-xl shadow-sm py-[-1px]">
            <CardContent className="p-0">
                <TableToolbar />
                <Table>
                    <TableHeader>
                        <TableRow className="bg-[#F3F4F8] h-[50px]">
                            <TableHead className="sticky left-0 z-10 bg-[#F3F4F8]">
                                <div className="flex items-center mt-1 ml-2 w-[250px]">
                                    <Checkbox
                                        checked={allSelected}
                                        // indeterminate={!allSelected && someSelected}
                                        onCheckedChange={toggleSelectAll}
                                        className="scale-125 border-[1.5px] border-[#E2E4E9]"
                                    />
                                    <p className="pl-4 text-center text-[#64676E] font-bold">Name</p>
                                </div>
                            </TableHead>
                            <TableHead className="font-bold text-[#64676E]">Phone No</TableHead>
                            <TableHead className="font-bold text-[#64676E]">Tag</TableHead>
                            <TableHead className="font-bold text-[#64676E]">Assigned Agent</TableHead>
                            <TableHead className="font-bold text-[#64676E]">Date</TableHead>
                            <TableHead className="font-bold text-[#64676E]">Action</TableHead>
                        </TableRow>
                    </TableHeader>

                    <TableBody>
                        {paginatedData.map((row) => (
                            <TableRow key={row.id}>
                                <TableCell className="sticky left-0 bg-white z-10">
                                    <div className="flex items-center gap-3 ml-2 w-[250px]">
                                        <Checkbox
                                            checked={!!selectedRows[row.id]}
                                            onCheckedChange={() => toggleRow(row.id)}
                                            className="scale-125 border-[1.5px] border-[#E2E4E9]"
                                        />
                                        <div className="relative">
                                            <Avatar>
                                                <div>
                                                    <AvatarImage src={`https://i.pravatar.cc/40?u=${row.id}`} />
                                                </div>
                                                <AvatarFallback className="font-bold">{row.name[0]}</AvatarFallback>
                                            </Avatar>
                                            {row.privateProfile && <img src={lockIcon} alt="" className="absolute z-10 right-0 bottom-0" />}
                                        </div>
                                        <div className="w-full text-wrap">
                                            <div className="font-bold">{row.name}</div>
                                            <div className="text-muted-foreground text-sm break-all">{row.email}</div>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="font-semibold text-[#64676E]">{row.phone}</TableCell>
                                <TableCell className="space-x-1">
                                    {row.tags.slice(0, 3).map((tag, i) => {
                                        const colorClasses = [
                                            "bg-blue-100 text-[#30587B]",
                                            "bg-green-100 text-[#378C5F]",
                                            "bg-red-100 text-[#8C1F0F]",
                                        ];

                                        const color = colorClasses[i % 3];
                                        return (
                                            <>
                                                <span
                                                    key={i}
                                                    className={`inline-flex items-center text-md rounded-md ${color} px-[15px]`}
                                                >
                                                    <span className="pr-1 text-lg scale-[1.2]">•</span>
                                                    <span className="font-semibold text-xs">{tag}</span>
                                                </span>
                                            </>
                                        )
                                    })}
                                    {row.tags.length > 3 && <span className="font-semibold text-xs p-[5px] px-[12px] border-2 border-[#E2E4E9] text-md rounded-md cursor-pointer hover:bg-[#F3F4F8]">+{row.tags.length - 3}</span>}
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <Avatar className="w-6 h-6">
                                            <AvatarImage src={row.agent.avatar} />
                                            <AvatarFallback>{row.agent.name[0]}</AvatarFallback>
                                        </Avatar>
                                        <span className="text-sm">{row.agent.name}</span>
                                    </div>
                                </TableCell>
                                <TableCell>{row.date}</TableCell>
                                <TableCell>
                                    <div className="relative flex items-center">
                                        <Popover>
                                            <PopoverTrigger>
                                                <Button size="icon" variant="ghost">
                                                    <MoreVertical className="w-4 h-4" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0 right-0 absolute">
                                                <div className="flex flex-col gap-2">
                                                    <div className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4">
                                                        <Edit className="w-4 h-4" />
                                                        <span className="text-sm font-bold">Edit</span>
                                                    </div>
                                                    <div className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4">
                                                        <Trash className="w-4 h-4" />
                                                        <span className="text-sm font-bold">Delete</span>
                                                    </div>
                                                </div>
                                            </PopoverContent>
                                        </Popover>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
                    <Button
                        variant="outline"
                        size="lg"
                        className="border-[1.5px] border-[#E2E4E9] w-[100px] md:w-auto"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    >
                        <img src={previousArrow} alt="prev" className="mr-2" />
                        Previous
                    </Button>

                    <div className="space-x-1 hidden lg:flex items-center">
                        {pagesToShow().map((page, idx) => (
                            <Button
                                key={idx}
                                size="sm"
                                variant="ghost"
                                onClick={() => typeof page === "number" && setCurrentPage(page)}
                                className={
                                    page === currentPage
                                        ? "rounded-md w-8 h-8 bg-[#F8F8F8] text-black"
                                        : "rounded-md w-8 h-8 text-muted-foreground"
                                }
                                disabled={page === "..."}
                            >
                                {page}
                            </Button>
                        ))}
                    </div>
                    <div className="flex lg:hidden items-center">
                        <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-md h-8 bg-[#F8F8F8] text-black"
                            disabled={true}
                        >
                            {currentPage}
                        </Button>
                        <span className="text-muted-foreground">of</span>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-md h-8 bg-[#F8F8F8] text-black"
                            disabled={true}
                        >
                            {totalPages}
                        </Button>
                    </div>

                    <Button
                        variant="outline"
                        size="lg"
                        className="border-[1.5px] border-[#E2E4E9] w-[100px] md:w-auto"
                        disabled={currentPage === totalPages}
                        onClick={() =>
                            setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                        }
                    >
                        Next
                        <img src={nextArrow} alt="next" className="ml-2" />
                    </Button>
                </div>


            </CardContent>
        </Card>
    )
}
