import React, { useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"

interface InvoiceFilterBarProps {
  onStatusChange?: (status: string) => void
  onSearch?: (query: string) => void
}

const InvoiceFilterBar: React.FC<InvoiceFilterBarProps> = ({
  onStatusChange,
  onSearch,
}) => {
  const { t } = useTranslation()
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
    { key: "all", label: t("invoice.invoice_filter.all") },
    { key: "paid", label: t("invoice.invoice_filter.paid") },
    { key: "unpaid", label: t("invoice.invoice_filter.unpaid") },
    { key: "overdue", label: t("invoice.invoice_filter.overdue") },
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

      {/* Right side - Search */}
      <div className="flex items-center gap-2 w-full md:w-auto">
        <div className="relative flex-1 md:w-[240px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            type="text"
            placeholder={t("invoice.invoice_filter.search_placeholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            className="pl-9 h-[38px] rounded-md"
          />
        </div>
      </div>
    </div>
  )
}

export default InvoiceFilterBar
