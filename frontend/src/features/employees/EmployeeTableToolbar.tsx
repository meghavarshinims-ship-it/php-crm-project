// import { Button } from "@/components/ui/button"
// import { ChevronRight, Search } from "lucide-react"
// import { Input } from "@/components/ui/input"
// import React, { useState } from "react"
// import { IconFilter2 } from '@tabler/icons-react'
// import { toast } from "sonner"
// import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu' // example import

// type TableToolbarProps = {
//     selectedRowsData: Record<number, boolean>
//     setSearchedValue: (value: any) => void
// }

// const EmployeeTableToolbar = React.memo(({ selectedRowsData, setSearchedValue }: TableToolbarProps) => {
//     const [search, setSearch] = useState('')
//     return (
//         <div className="flex justify-between items-center w-full p-[12px] flex-col lg:flex-row gap-3 lg:gap-0">
//             <div className="flex items-center gap-2">
//                 {/* <Input placeholder="Search Employee" className="text-muted-foreground w-[200px]" value={search} onChange={(e) => setSearch(e.target.value)} /> */}
//                 <div className="relative">
//                     <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
//                     <input
//                         type="text"
//                         placeholder="Olivia Rhye"
//                         // value={searchTerm}
//                         // onChange={(e) => setSearchTerm(e.target.value)}
//                         className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg  w-64 "
//                     />
//                 </div>
//                 <DropdownMenu>
//                     <DropdownMenuTrigger asChild>
//                         <Button variant="outline">status</Button>
//                     </DropdownMenuTrigger>
//                     <DropdownMenuContent>

//                         <DropdownMenuItem onClick={() => { }}>All</DropdownMenuItem>
//                         <DropdownMenuItem onClick={() => { }}>Active</DropdownMenuItem>
//                         <DropdownMenuItem onClick={() => { }}>Inactive</DropdownMenuItem>
//                     </DropdownMenuContent>
//                     <ChevronRight className="h-4 w-4 transform rotate-90" />
//                 </DropdownMenu>
//                 {/* <Button variant="outline" onClick={() => {
//                     if (search.length === 0) return toast.warning('Please enter search value', { duration: 2000 })
//                     setSearchedValue({ name: search })
//                 }}>
//                     <Search className="w-[24px] h-[24px] text-muted-foreground" />
//                 </Button> */}
//             </div>
//             <div className="flex gap-2 items-center">
//                 <button className="p-2 border bg-[var(--crm-btn-color)] text-white rounded-lg ">
//                     <img src="/public/images/Employee/AddIcon.svg" alt="AddIcon" />
//                 </button>
//                 <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 ">
//                     <img src="/public/images/Employee/exportArrow.svg" alt="ExportIcon" />
//                 </button>
//                 <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 ">
//                     <IconFilter2 className="h-4 w-4" />
//                 </button>
//             </div>
//         </div>
//     )
// })

// export default EmployeeTableToolbar
import { Button } from "@/components/ui/button"
import { ChevronDown, Search } from "lucide-react"
import React, { useState, useEffect, useRef } from "react"
import { useEmployeeStore } from '@/stores/employeeStore'
import { IconFilter2 } from '@tabler/icons-react'
import { useNavigate, useParams } from "@tanstack/react-router"

const statusList = ["All", "Active", "Inactive"]

const EmployeeTableToolbar = React.memo(() => {
    const { searchedValue, setSearchedValue, statusFilter, setStatusFilter } = useEmployeeStore()
    const [searchInput, setSearchInput] = useState(searchedValue)
    const [statusMenuOpen, setStatusMenuOpen] = useState(false)
    const menuRef = useRef(null)
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })

    const handleAddemployee = () => {
        navigate({ to: `/${identifier}/employees/add` })
    }

    useEffect(() => {
        if (!statusMenuOpen) return
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !(menuRef.current as any).contains(e.target)) setStatusMenuOpen(false);
        };
        window.addEventListener("mousedown", handler);
        return () => window.removeEventListener("mousedown", handler);
    }, [statusMenuOpen]);

    return (
        <div className="flex justify-between items-center w-full p-3 flex-col lg:flex-row gap-3 lg:gap-0 bg-white">
            <div className="flex items-center gap-2">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
                    <input
                        type="text"
                        placeholder="Search Employee"
                        value={searchInput}
                        onChange={e => setSearchInput(e.target.value)}
                        onKeyDown={e => {
                            if (e.key === "Enter") setSearchedValue(searchInput)
                        }}
                        className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-64"
                    />
                </div>
                <div className="relative" ref={menuRef}>
                    <Button
                        variant="outline"
                        className="flex items-center"
                        onClick={() => setStatusMenuOpen((prev) => !prev)}
                    >
                        {statusFilter}
                        <ChevronDown className="h-4 w-4 ml-2" />
                    </Button>
                    {statusMenuOpen && (
                        <div className="absolute mt-2 left-0 z-20 bg-white rounded-lg border w-36 shadow-lg">
                            {statusList.map(status => (
                                <div
                                    key={status}
                                    className="px-4 py-2 text-sm cursor-pointer hover:bg-gray-100"
                                    onClick={() => { setStatusFilter(status); setStatusMenuOpen(false); }}
                                >
                                    {status}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <div className="flex gap-2 items-center">
                <Button className="p-2 border bg-[var(--crm-btn-color)] text-white rounded-lg" onClick={handleAddemployee} variant={'default'}>
                    <img src="/images/Employee/AddIcon.svg" alt="AddIcon" />
                </Button>
                <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                    <img src="/images/Employee/exportArrow.svg" alt="ExportIcon" />
                </button>
                <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                    <IconFilter2 className="h-4 w-4" />
                </button>
            </div>
        </div>
    )
});
export default EmployeeTableToolbar;


// import { Button } from "@/components/ui/button"
// import { Search } from "lucide-react"
// import { Input } from "@/components/ui/input"
// import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu' // example import

// const statusOptions = [
//     'All', 'Active', 'Inactive', // Add more as needed
// ];

// const EmployeeTableToolbar = React.memo(({ selectedRowsData, setSearchedValue, status, setStatus, onExport }) => {
//     const [search, setSearch] = useState('');

//     return (
//         <div className="flex justify-between items-center w-full p-[12px] flex-col lg:flex-row gap-3 lg:gap-0">
//             <div className="flex items-center gap-2">
//                 <Input
//                     placeholder="Search Employee"
//                     className="text-muted-foreground w-[200px]"
//                     value={search}
//                     onChange={(e) => setSearch(e.target.value)}
//                 />
//                 <Button variant="outline" onClick={() => setSearchedValue({ name: search })}>
//                     <Search className="w-[24px] h-[24px] text-muted-foreground" />
//                 </Button>
//                 <DropdownMenu>
//                     <DropdownMenuTrigger asChild>
//                         <Button variant="outline">{status}</Button>
//                     </DropdownMenuTrigger>
//                     <DropdownMenuContent>
//                         {statusOptions.map(opt => (
//                             <DropdownMenuItem key={opt} onClick={() => setStatus(opt)}>{opt}</DropdownMenuItem>
//                         ))}
//                     </DropdownMenuContent>
//                 </DropdownMenu>
//             </div>
//             <div className="flex gap-2 items-center">
//                 <Button variant="outline" onClick={onExport}>Export</Button>
//             </div>
//         </div>
//     )
// })
