import React from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button"

type Props = {
  onSearch?: (e: React.ChangeEvent<HTMLInputElement>) => void
  onAddReseller?: () => void
  onExport?: () => void
  onImport?: () => void
  searchQuery: string
}

const ResellerTableToolbar: React.FC<Props> = ({
  onSearch,
  onAddReseller,
  searchQuery,
}) => {
  return (
    <div className="flex w-full items-center justify-between bg-white p-4 border-b">
      {/* Search Field */}
      <div className="relative w-full sm:w-[300px]">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
        <Input
          type="text"
          placeholder="Search reseller..."
          value={searchQuery}
          onChange={onSearch}
          className="pl-8"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onAddReseller}
                className="p-2 bg-[var(--crm-btn-color)] text-white rounded-lg"
                variant="default"
              >
                <img src="/images/Employee/AddIcon.svg" alt="AddIcon" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" align="center">
              <p>Add Reseller</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  )
}

export default ResellerTableToolbar
