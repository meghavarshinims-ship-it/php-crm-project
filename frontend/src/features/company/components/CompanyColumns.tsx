import { useState } from "react"
import type { ColumnDef, Column } from "@tanstack/react-table"
import { useNavigate, useParams } from "@tanstack/react-router"
import { MoreVertical, Trash2, ArrowUpDown, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { toast } from "@/lib/toast-utils"
import { Checkbox } from "@/components/ui/checkbox"
// import { useDeleteCompany } from "../hooks/useCompany"

// 🧩 Company type (matches your API)
export interface Company {
  company_id: number
  company_name: string
  company_email: string
  contact_person: string | null
  mobile_number: string
  reseller_name: string | null
  package: string | null
  user_count: number
  status: string
  logo?: string | null
}

interface GetCompanyColumnsProps {
  isReseller: boolean 
}
const avatarPalette = [
  { bg: "#FEE2E2", text: "#B91C1C" },
  { bg: "#DCFCE7", text: "#166534" },
  { bg: "#DBEAFE", text: "#1E3A8A" },
  { bg: "#FEF9C3", text: "#92400E" },
  { bg: "#EDE9FE", text: "#5B21B6" },
  { bg: "#FCE7F3", text: "#9D174D" },
  { bg: "#FFEDD5", text: "#C2410C" },
  { bg: "#F3F4F6", text: "#111827" },
  { bg: "#CCFBF1", text: "#0F766E" },
  { bg: "#E0E7FF", text: "#3730A3" },
]
export const getCompanyColumns = ({
  isReseller
}: GetCompanyColumnsProps): ColumnDef<Company, any>[] => {
  const columns: ColumnDef<Company, any>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <div className="w-[30px]">
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
            aria-label="Select all"
            className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
          />
        </div>
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
          className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
        />
      ),
      enableSorting: false,
      enableHiding: false,
      size: 40,
    },
  ]

 columns.push({
  accessorKey: "company_name",
  enableSorting: true,
  header: ({ column }: { column: Column<Company, unknown> }) => (
    <Button
      variant="ghost"
      className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
      onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
    >
      Company Name
      <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
    </Button>
  ),
  cell: ({ row }) => {
    const company = row.original

    // ✅ Function to deterministically pick a color based on company name
    const getColorForName = (name: string) => {
      const index = name
        .split("")
        .reduce((acc, char) => acc + char.charCodeAt(0), 0) % avatarPalette.length
      return avatarPalette[index]
    }

    const colors = company.company_name ? getColorForName(company.company_name) : { bg: "#F3F4F6", text: "#111827" }

    return (
      <div className="flex items-center gap-2">
        {company.logo ? (
          <img
            src={company.logo} // make sure this is a full URL
            alt={company.company_name}
            className="h-8 w-8 rounded-full object-cover"
          />
        ) : (
          <div
            className="h-8 w-8 rounded-full flex items-center justify-center font-semibold"
            style={{ backgroundColor: colors.bg, color: colors.text }}
          >
            {company.company_name?.[0].toUpperCase()}
          </div>
        )}
        <span className="text-gray-800 font-medium">{company.company_name}</span>
      </div>
    )
  },
})

  
  // ✅ Show only if NOT reseller
  if (!isReseller) {
    columns.push({
      accessorKey: "reseller_name",
      enableSorting: true,
      header: ({ column }: { column: Column<Company, unknown> }) => (
        <Button
          variant="ghost"
          className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Reseller Name
          <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="text-gray-700">
          {row.original.reseller_name || "—"}
        </span>
      ),
    })
  }
  // ✅ Company Email
  columns.push({
    accessorKey: "company_email",
    enableSorting: true,
    header: ({ column }: { column: Column<Company, unknown> }) => (
      <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Company Email
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="text-gray-700">{row.original.company_email}</div>
    ),
  })

  // ✅ Contact Person
  columns.push({
    accessorKey: "contact_person",
    header: () => <div className="w-[180px] font-semibold">Contact Person</div>,
    cell: ({ row }) => (
      <div className="text-gray-700">{row.original.contact_person || "—"}</div>
    ),
  })

  // ✅ Mobile Number
  columns.push({
    accessorKey: "mobile_number",
    enableSorting: true,
    header: ({ column }: { column: Column<Company, unknown> }) => (
      <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Mobile Number
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="text-gray-700">{row.original.mobile_number}</div>
    ),
  })

  // ✅ User Count
  columns.push({
    accessorKey: "user_count",
    enableSorting: true,
    header: ({ column }: { column: Column<Company, unknown> }) => (
      <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        User Count
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="text-gray-700">{row.original.user_count}</div>
    ),
  })

  // ✅ Status
  columns.push({
    accessorKey: "status",
    enableSorting: true,
    header: () => <div className="w-[80px] font-semibold">Status</div>,
    cell: ({ row }) => {
      const status = row.original.status
      const color =
        status === "active"
          ? "text-green-600 bg-green-100"
          : status === "inactive"
          ? "text-red-600 bg-red-100"
          : "text-gray-600 bg-gray-100"
      const dotColor =
        status === "active"
          ? "bg-green-600"
          : status === "inactive"
          ? "bg-red-600"
          : "bg-gray-400"

      return (
        <div
          className={`flex items-center justify-center gap-2 font-medium capitalize p-1 rounded-sm ${color}`}
        >
          <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>
          {status}
        </div>
      )
    },
  })

  // ✅ Actions
  columns.push({
    id: "action",
    header: () => <div className="font-semibold text-center">Action</div>,
    cell: ({ row }) => {
      const company = row.original
      const [deleteDialog, setDeleteDialog] = useState(false)
      const [loading, setLoading] = useState(false)
      const navigate = useNavigate()
      const { identifier } = useParams({ strict: false }) as { identifier?: string }

      // const deleteCompanyMutation = useDeleteCompany(() => refetchCompanies())

      const handleEdit = (e: React.MouseEvent) => {
        e.stopPropagation()
        navigate({ to: `/${identifier}/company/${company.company_id}` })
      }

      const confirmDelete = async () => {
        setLoading(true)
        try {
          // await deleteCompanyMutation.mutateAsync(company.company_id)
          toast.success("Company deleted successfully", { duration: 3000 })
          // refetchCompanies()
        } catch {
          toast.error("Failed to delete company.", { duration: 3000 })
        } finally {
          setLoading(false)
          setDeleteDialog(false)
        }
      }

      return (
        <>
          <Popover>
            <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button size="icon" variant="ghost">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-[160px] p-0 right-0 absolute">
              <div className="flex flex-col">
                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={handleEdit}
                >
                  <Pencil className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground ml-1">
                    Edit
                  </span>
                </div>

                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={(e) => {
                    e.stopPropagation()
                    setDeleteDialog(true)
                  }}
                >
                  <Trash2 className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">
                    Delete
                  </span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* 🗑 Delete Dialog */}
          <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Are you sure?</DialogTitle>
                <DialogDescription>
                  You want to delete this company. This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={loading}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={confirmDelete}
                  disabled={loading}
                >
                  {loading ? "Deleting..." : "Delete"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )
    },
  })

  return columns
}
