import { useEffect, useMemo, useState } from "react"
import { ChevronDownIcon, MoreVertical, Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Checkbox } from "@/components/ui/checkbox"
import Pagination from "@/components/pagination/pagination"
import { CommonTable } from "@/components/common-table/CommonTable"
import SendLeftArrowIcon from "../../../../assets/send_leftarrowicon.svg"
import EyeOpen from "../../../../assets/eye-open.png"
import RightSendIcon from "../../../../assets/right-sendicon.svg"
import alertCircle from "../../../../assets/alert-circle.svg"
import { ContactFilterRow } from "./contactfilter"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

/* ---------------- Types ---------------- */

type Contact = {
  id: number
  name: string
  timezone: string
  esp: "gmail" | "outlook"
  sent: number
  opened: number
  replied: number
  leadStatus: "Interested" | "Out of Office" | "Not Interested" | "Unassigned"
  status: string
}

/* ---------------- Status Badge ---------------- */

function LeadStatusBadge({ status }: { status: Contact["leadStatus"] }) {
  const colorMap: Record<string, string> = {
    Interested: "bg-green-500",
    "Out of Office": "bg-yellow-500",
    "Not Interested": "bg-red-500",
    Unassigned: "bg-gray-400",
  }

  return (
    <div className="flex items-center gap-2">
      <span className={`h-2 w-2 rounded-full ${colorMap[status]}`} />
      <span className="text-sm">{status}</span>
    </div>
  )
}

/* ---------------- Main Component ---------------- */

export default function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [perPage] = useState(20)
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)

  const lastPage = Math.ceil(total / perPage)

  /* -------- Selection Logic -------- */

  const isAllSelected = contacts.length > 0 && selectedIds.length === contacts.length

  const toggleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? contacts.map((c) => c.id) : [])
  }

  const toggleSelectRow = (id: number, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((x) => x !== id)
    )
  }


  const contactColumns = useMemo(
    () => [
      {
        id: "select",
        header: () => (
          <Checkbox
            checked={isAllSelected}
            onCheckedChange={(checked) =>
              toggleSelectAll(checked === true)
            }
          />
        ),
        cell: ({ row }: any) => (
          <Checkbox
            checked={selectedIds.includes(row.original.id)}
            onCheckedChange={(checked) =>
              toggleSelectRow(row.original.id, checked === true)
            }
          />
        ),
      },
      {
        accessorKey: "name",
        header: "Numbers",
        cell: ({ row }: any) => (
          <div>
            <p className="text-sm font-medium">{row.original.name}</p>
            <p className="text-xs text-gray-500">
              {row.original.timezone}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "esp",
        header: "Lead ESP",
        cell: ({ value }: any) => (
          <img
            src={value === "gmail" ? "/gmail.svg" : "/outlook.svg"}
            alt="esp"
            className="h-5"
          />
        ),
      },
      {
        accessorKey: "sent",
        header: () => (
          <div className="flex items-center gap-1">
            <img src={SendLeftArrowIcon} className="h-4 w-4" />
            <span>Sent</span>
          </div>
        ),
      },
      {
        accessorKey: "opened",
        header: () => (
          <div className="flex items-center gap-1">
            <img src={EyeOpen} className="h-4 w-4" />
            <span>Opened</span>
          </div>
        ),
      },
      {
        accessorKey: "replied",
        header: () => (
          <div className="flex items-center gap-1">
            <img src={RightSendIcon} className="h-4 w-4" />
            <span>Replied</span>
          </div>
        ),
      },
      {
        accessorKey: "leadStatus",
        header: () => (
          <div className="flex items-center gap-1">
            <span>Lead Status</span>
            <img src={alertCircle} className="h-4 w-4" />
          </div>
        ),
        cell: ({ row }: any) => (
          <LeadStatusBadge status={row.getValue("leadStatus")} />
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }: any) => (
          <span className="text-sm text-gray-600">
            {row.getValue("status")}
          </span>
        ),
      },
      {
        id: "action",
        header: "Action",
        cell: () => (
          <MoreVertical className="h-4 w-4 cursor-pointer text-gray-500" />
        ),
      },
    ],
    [contacts, selectedIds, isAllSelected]
  )

  /* -------- Mock API -------- */

  useEffect(() => {
    setIsLoading(true)

    setTimeout(() => {
      try {
        const data: Contact[] = [
          {
            id: 1,
            name: "Kierra Westervelt",
            timezone: "Outside of Timezone",
            esp: "gmail",
            sent: 1234,
            opened: 5678,
            replied: 5678,
            leadStatus: "Unassigned",
            status: "Not Contacted",
          },
          {
            id: 2,
            name: "Amari Caldwell",
            timezone: "Outside of Timezone",
            esp: "outlook",
            sent: 2345,
            opened: 1500,
            replied: 1500,
            leadStatus: "Interested",
            status: "Not Contacted",
          },
        ]

        setContacts(data)
        setTotal(data.length)
        setIsLoading(false)
      } catch {
        setIsError(true)
        setIsLoading(false)
      }
    }, 800)
  }, [page, search])

  /* ---------------- Render ---------------- */

  return (
    <div className="space-y-4 p-4">
      <ContactFilterRow />

      {/* Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-[300px]">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>

        <div className="flex items-center gap-4">
          <Tabs defaultValue="percent">
            <TabsList className="rounded-xl border p-1">
              <TabsTrigger value="count">Show Count</TabsTrigger>
              <TabsTrigger value="percent">Show %</TabsTrigger>
            </TabsList>
          </Tabs>

          <Select>
            <SelectTrigger className="w-[120px] rounded-xl">
              <SelectValue placeholder="Sort by" />
              <ChevronDownIcon className="h-4 w-4" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="opened">Opened</SelectItem>
              <SelectItem value="replied">Replied</SelectItem>
              <SelectItem value="status">Status</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <Card className="p-4 space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <Card className="py-6 text-center text-red-500">
          Failed to load contacts
        </Card>
      ) : (
        <CommonTable columns={contactColumns} data={contacts} />
      )}

      {contacts.length > 0 && (
        <Pagination
          page={page}
          total={total}
          pageSize={perPage}
          onPageChange={setPage}
          lastSize={lastPage}
        />
      )}
    </div>
  )
}
