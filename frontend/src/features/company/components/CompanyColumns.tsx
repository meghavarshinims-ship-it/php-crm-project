import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Ban, MoreVertical, Trash2, ArrowUpDown, Pencil } from "lucide-react"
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

export interface Company {
  "Company Id": number
  "Company Email": string
  "Contact Person": string | null
  "Mobile Number": string
  "Reseller Name": string | null
  "Package": string | null
  "User Count": number
  "Status": string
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

export const getCompanyColumns = (
  onDelete?: (id: number) => void
): ColumnDef<Company, any>[] => [
 {
    id: 'select',
    header: ({ table }) => (
      <div className="w-[30px]">
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && 'indeterminate')
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
          className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none "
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
  {
    accessorKey: "Reseller Name",
    enableSorting: true,
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        Reseller Name
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    cell: ({ row }) => {
      const name = row.original["Reseller Name"] || "—"
      const firstLetter = name !== "—" ? name.charAt(0).toUpperCase() : "?"
      const paletteIndex = row.index % avatarPalette.length
      const { bg, text } = avatarPalette[paletteIndex]

      return (
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 flex items-center justify-center rounded-full font-semibold border border-gray-200"
            style={{ backgroundColor: bg, color: text }}
          >
            {firstLetter}
          </div>
          <span className="text-gray-800 font-medium">{name}</span>
        </div>
      )
    },
  },

  // ✅ 2️⃣ Company Email (sortable)
  {
    accessorKey: "Company Email",
    enableSorting: true,
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        Companies Email
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="text-gray-700">{row.original["Company Email"]}</div>
    ),
  },

  // ✅ 3️⃣ Contact Person (not mandatory, not sortable)
  {
    accessorKey: "Contact Person",
    header: () => (
      <div className="w-[180px] font-semibold">Contact Person</div>
    ),
    cell: ({ row }) => (
      <div className="text-gray-700">
        {row.original["Contact Person"] || "—"}
      </div>
    ),
  },

  // ✅ 4️⃣ Mobile Number (sortable)
  {
    accessorKey: "Mobile Number",
    enableSorting: true,
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        Mobile Number
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="text-gray-700">{row.original["Mobile Number"]}</div>
    ),
  },

  // ✅ 5️⃣ Package (not mandatory)
  {
    accessorKey: "Package",
    header: () => <div className="w-[120px] font-semibold">Package</div>,
    cell: ({ row }) => (
      <div className="text-gray-700">{row.original["Package"] || "—"}</div>
    ),
  },

  // ✅ 6️⃣ User Count (sortable numeric)
  {
    accessorKey: "User Count",
    enableSorting: true,
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        User Count
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="text-gray-700">{row.original["User Count"]}</div>
    ),
  },

  // ✅ 7️⃣ Status (sortable)
  {
  accessorKey: "Status",
  enableSorting: true,
  header: () => <div className="w-[80px] font-semibold">Status</div>,
  cell: ({ row }) => {
    const status = row.original["Status"]

    // Define colors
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
},


  // ✅ 8️⃣ Action (Delete & Block)
  {
  id: "action",
  header: () => <div className="font-semibold text-center">Action</div>,
  cell: ({ row }) => {
    const company = row.original
    const [deleteDialog, setDeleteDialog] = useState(false)
    const [blockDialog, setBlockDialog] = useState(false)
    const [loading, setLoading] = useState(false)

    // 🔹 Optional edit handler
    const handleEdit = (e: React.MouseEvent) => {
      e.stopPropagation()
      // Example: navigate or open modal here
      console.log("Edit company:", company["Company Id"])
      toast.info(`Editing ${company["Company Email"]}`)
    }

    const confirmDelete = async () => {
      setLoading(true)
      setTimeout(() => {
        onDelete?.(company["Company Id"])
        toast.success("Company deleted successfully", { duration: 3000 })
        setLoading(false)
        setDeleteDialog(false)
      }, 800)
    }

    const confirmBlock = async () => {
      setLoading(true)
      setTimeout(() => {
        toast.success(
          `${company["Company Email"]} has been blocked successfully`,
          { duration: 3000 }
        )
        setLoading(false)
        setBlockDialog(false)
      }, 800)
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
              {/* ✏️ Edit */}
              <div
                className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                onClick={handleEdit}
              >
                <Pencil className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-semibold text-muted-foreground ml-1">
                  Edit
                </span>
              </div>

              {/* 🗑 Delete */}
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

              {/* 🚫 Block */}
              <div
                className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                onClick={(e) => {
                  e.stopPropagation()
                  setBlockDialog(true)
                }}
              >
                <Ban className="w-5 h-5 text-muted-foreground" />
                <span className="text-sm font-semibold text-muted-foreground">
                  Block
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

        {/* 🚫 Block Dialog */}
        <Dialog open={blockDialog} onOpenChange={setBlockDialog}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Block Company?</DialogTitle>
              <DialogDescription>
                You are about to block {company["Company Email"]}. This will
                restrict their access immediately.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" disabled={loading}>
                  Cancel
                </Button>
              </DialogClose>
              <Button
                className="bg-orange-600 hover:bg-orange-700 text-white"
                onClick={confirmBlock}
                disabled={loading}
              >
                {loading ? "Blocking..." : "Confirm"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    )
  },
}

]
