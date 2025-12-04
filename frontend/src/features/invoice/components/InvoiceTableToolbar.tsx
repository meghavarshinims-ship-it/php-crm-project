import React, { useState } from "react"
import { Search,
  // Filter, 
// CloudUpload 
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

interface InvoiceFilterBarProps {
  onStatusChange?: (status: string) => void
  onSearch?: (query: string) => void

  
}

const InvoiceFilterBar: React.FC<InvoiceFilterBarProps> = ({
  onStatusChange,
  onSearch,
}) => {
  const [activeTab, setActiveTab] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")

  const handleTabChange = (status: string) => {
    setActiveTab(status)
    onStatusChange?.(status)
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchQuery(value)
    onSearch?.(value)
  }

  const tabs = [
    { key: "all", label: "All" },
    { key: "paid", label: "Paid" },
    { key: "unpaid", label: "Unpaid" },
    { key: "overdue", label: "Overdue" },
  ]

  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-white border rounded-t-lg rounded-b-none p-3 shadow-sm">
      {/* Left side - Status Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => (
          <Button
            key={tab.key}
            variant={activeTab === tab.key ? "default" : "outline"}
            className={`h-8 px-4 text-sm font-medium rounded-md h-[38px] ${
              activeTab === tab.key
                ? "bg-[var(--crm-btn-color)] text-white hover:bg-blue-700"
                : "bg-gray-50 text-gray-700 hover:bg-gray-100"
            }`}
            onClick={() => handleTabChange(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Right side - Search + Filter */}
      <div className="flex items-center gap-2 w-full md:w-auto">
        <div className="relative flex-1 md:w-[240px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="pl-9 h-[38px] rounded-md"
          />
        </div>
          {/* <Button variant="outline" size="sm" className="flex items-center gap-1 h-[38px] bg-gray-50 text-gray-700 hover:bg-gray-100">
            <CloudUpload className="w-4 h-4" /> Export
          </Button> */}
       {/* <Button
          variant="outline"
          className="flex items-center gap-2 h-9 px-3 text-sm font-medium h-[38px]"
        >
          <Filter className="w-4 h-4" /> Filter
        </Button> */}
      </div>
    </div>
  )
}

export default InvoiceFilterBar
