"use client"

import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import AddTemplatesDialog from "./AddEditDefaultTemplateDialog"

interface TableToolbarProps {
    search: string
    onSearch: (value: string) => void
}

export default function TableToolbar({ search, onSearch }: TableToolbarProps) {
    return (
        <div>
            <div className="pr-0 pt-2 grid md:grid-cols-1 lg:grid-cols-2 w-full gap-2">
                {/* 🔍 Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
                    <Input
                        type="text"
                        placeholder="Search Templates"
                        value={search}
                        onChange={(e) => onSearch(e.target.value)}
                        className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-full md:w-[19rem]"
                    />
                </div>

                {/* ➕ Add Template */}
                <div className="relative ml-auto">
                    <div className="flex flex-wrap gap-2">
                        <AddTemplatesDialog showTrigger />
                    </div>
                </div>
            </div>
        </div>
    )
}
