import React from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"

type Props = {
  onSearch?: (query: string) => void
  searchQuery?: string
}

const CompanyTableToolbar: React.FC<Props> = ({ onSearch, searchQuery = "" }) => {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    onSearch?.(value)
  }

  return (
    <div className="flex w-full items-center bg-white p-4">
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
    </div>
  )
}

export default CompanyTableToolbar
