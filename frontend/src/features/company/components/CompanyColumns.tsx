import { useState } from "react"
import { TFunction } from "i18next"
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
// import { Checkbox } from "@/components/ui/checkbox"
import { useDeleteCompany } from "../hooks/useCompany"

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
  is_email_verified: boolean
}

interface GetCompanyColumnsProps {
  isReseller: boolean
  t: TFunction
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
  isReseller,
  t,
}: GetCompanyColumnsProps): ColumnDef<Company, any>[] => {
  const columns: ColumnDef<Company, any>[] = [
    // {
    //   id: "select",
    //   header: ({ table }) => (
    //     <div className="w-[30px]">
    //       <Checkbox
    //         checked={
    //           table.getIsAllPageRowsSelected() ||
    //           (table.getIsSomePageRowsSelected() && "indeterminate")
    //         }
    //         onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
    //         aria-label="Select all"
    //         className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
    //       />
    //     </div>
    //   ),
    //   cell: ({ row }) => (
    //     <Checkbox
    //       checked={row.getIsSelected()}
    //       onCheckedChange={(value) => row.toggleSelected(!!value)}
    //       aria-label="Select row"
    //       className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
    //     />
    //   ),
    //   enableSorting: false,
    //   enableHiding: false,
    //   size: 40,
    // },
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
        {t("company.columns.company_name", { defaultValue: "Company Name" })}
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
              className="h-8 w-8 rounded-full flex items-center justify-center font-normal"
              style={{ backgroundColor: colors.bg, color: colors.text }}
            >
              {company.company_name?.[0].toUpperCase()}
            </div>
          )}
          <span className="text-gray-800 font-medium truncate block max-w-full capitalize">{company.company_name}</span>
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
          {t("company.columns.reseller_name", { defaultValue: "Reseller Name" })}
          <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="text-gray-700 capitalize">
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
        {t("company.columns.company_email", { defaultValue: "Company Email" })}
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
    header: () => (
      <div className="w-[180px] font-semibold">
        {t("company.columns.contact_person", { defaultValue: "Contact Person" })}
      </div>
    ),
    cell: ({ row }) => (
      <div className="text-gray-700 capitalize">{row.original.contact_person || "—"}</div>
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
        {t("company.columns.mobile_number", { defaultValue: "Mobile Number" })}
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
        {t("company.columns.user_count", { defaultValue: "User Count" })}
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="text-gray-700">{row.original.user_count}</div>
    ),
  })

  if (!isReseller) {
    columns.push({
      accessorKey: "is_email_verified",
      enableSorting: true,
      header: ({ column }: { column: Column<Company, unknown> }) => (
        <Button
          variant="ghost"
          className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("company.columns.is_email_verified", { defaultValue: "Email Verified" })}

        </Button>
      ),
      cell: ({ row }) => (
        <div
          className={`inline-block w-[100px] text-center px-2 py-1 rounded-sm text-xs font-semibold ${row.original.is_email_verified
            ? "bg-[#E3F8EA] text-[#2AAE6C]"
            : "bg-[#FDE9EA] text-[#ED4C5C]"
            }`}
        >
          {row.original.is_email_verified
            ? t("common.verified", { defaultValue: "Verified" })
            : t("common.not_verified", { defaultValue: "Not Verified" })}
        </div>
      ),
    })
  }

  // ✅ Status
  // columns.push({
  //   accessorKey: "status",
  //   enableSorting: true,
  //   header: () => (
  //     <div className="w-[80px] font-semibold">
  //       {t("company.columns.status", { defaultValue: "Status" })}
  //     </div>
  //   ),
  //   cell: ({ row }) => {
  //     const status = row.original.status
  //     const color =
  //       status === "active"
  //         ? "text-green-600 bg-green-100"
  //         : status === "inactive"
  //         ? "text-red-600 bg-red-100"
  //         : "text-gray-600 bg-gray-100"
  //     const dotColor =
  //       status === "active"
  //         ? "bg-green-600"
  //         : status === "inactive"
  //         ? "bg-red-600"
  //         : "bg-gray-400"

  //       return (
  //         <div
  //           className={`flex items-center justify-center gap-2 max-w-[100px] font-medium capitalize p-1 px-2 rounded-sm ${color}`}
  //         >
  //           <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dotColor}`}></span>
  //           <div className="truncate">{status}</div>
  //         </div>
  //       )
  //     },
  //   })

  // ✅ Actions
  // ✅ Actions
  columns.push({
    id: "action",
    header: () => (
      <div className="font-semibold text-center">
        {t("company.columns.action", { defaultValue: "Action" })}
      </div>
    ),
    cell: ({ row }) => {
      const company = row.original
      const [deleteDialog, setDeleteDialog] = useState(false)
      const [loading, setLoading] = useState(false)
      const navigate = useNavigate()
      const { identifier } = useParams({ strict: false }) as { identifier?: string }

      // ✅ Correct: Call the hook, don’t access mutate on the hook itself
      const deleteCompanyMutation = useDeleteCompany(() => { })

      const handleEdit = (e: React.MouseEvent) => {
        e.stopPropagation()
        navigate({ to: `/${identifier}/company/${company.company_id}` })
      }

      const handleDelete = async () => {
        setLoading(true)
        deleteCompanyMutation.mutate(company.company_id, {
          onSuccess: () => {
            setDeleteDialog(false)
            setLoading(false)
          },
          onError: (err: any) => {
            toast.error(err?.response?.data?.message || "Delete failed", { duration: 3000 })
            setLoading(false)
          },
        })
      }

      return (
        <>
          <Popover>
            <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button size="icon" variant="ghost">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-[140px] p-0 right-0 absolute">
              <div className="flex flex-col">
                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={handleEdit}
                >
                  <Pencil className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">
                    {t("common.edit", { defaultValue: "Edit" })}
                  </span>
                </div>

                <div
                  className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                  onClick={() => setDeleteDialog(true)}
                >
                  <Trash2 className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">
                    {t("common.delete", { defaultValue: "Delete" })}
                  </span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* 🗑 Delete Dialog */}
          <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>
                  {t("company.delete.title", { defaultValue: "Are you sure?" })}
                </DialogTitle>
                <DialogDescription>
                  {t("company.delete.description", {
                    defaultValue: "You want to delete this company. This action cannot be undone.",
                  })}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={loading}>
                    {t("common.cancel", { defaultValue: "Cancel" })}
                  </Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={loading}
                >
                  {loading
                    ? t("common.deleting", { defaultValue: "Deleting..." })
                    : t("common.delete", { defaultValue: "Delete" })}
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
