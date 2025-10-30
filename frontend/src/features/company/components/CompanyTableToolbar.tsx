import React from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type Props = {
  onSearch?: (query: string) => void
  searchQuery?: string
  onPackageFilter?: (value: string) => void
  packageFilter?: string
}

const CompanyTableToolbar: React.FC<Props> = ({
  onSearch,
  searchQuery = "",
  onPackageFilter,
  packageFilter = "",
}) => {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    onSearch?.(value)
  }

  const handlePackageChange = (value: string) => {
    onPackageFilter?.(value)
  }

  return (
    <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white p-4">
      {/* Search box */}
      <div className="relative w-full sm:w-[300px]">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
        <Input
          type="text"
          placeholder="Search company..."
          value={searchQuery}
          onChange={handleSearchChange}
          className="pl-8"
        />
      </div>

      {/* Package filter */}
      <div className="w-full sm:w-[200px]">
        <Select value={packageFilter} onValueChange={handlePackageChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Filter by Package" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Packages</SelectItem>
            <SelectItem value="basic">Basic</SelectItem>
            <SelectItem value="standard">Standard</SelectItem>
            <SelectItem value="premium">Premium</SelectItem>
            <SelectItem value="enterprise">Enterprise</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

export default CompanyTableToolbar
