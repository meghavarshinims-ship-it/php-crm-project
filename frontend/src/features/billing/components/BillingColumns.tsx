import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { ColumnDef } from "@tanstack/react-table"
import { FileX, MoreVertical, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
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
import { useDeleteBill } from "../hooks/useBilling"

export interface CompanyInfo {
  id: number
  name: string
  logo?: string
}

export interface Billing {
  id: number
  company_id: number
  company_name: string | CompanyInfo
  billing_frequency: string
  billing_type: string
  cost: number
  billing_month: number
  billing_date: number
  billing_due_days: number
  tax_percentage: number
  invoice_notes?: string
}

export const getBillingColumns = (
  { setPage }: { setPage: (page: number) => void }
): ColumnDef<Billing, any>[] => [
  {
  accessorKey: "company_name",
  header: "Company",
  cell: ({ row }) => {
    const navigate = useNavigate()
    const company = row.original.company_name
    const name = typeof company === "object" ? company.name : company
    const logo =
      typeof company === "object" && company.logo
        ? company.logo
        : null
    const identifier  = 'admin' 
    const onCompanyClick = () => {
      navigate({ to: `/${identifier}/billing/${row.original.id}` })
    }

    const firstLetter = name ? name.charAt(0).toUpperCase() : "?"

    return (
      <div
        onClick={onCompanyClick}
        className="flex items-center gap-2 cursor-pointer"
      >
        {logo ? (
          <img
            src={logo}
            alt={name}
            className="w-8 h-8 rounded-full object-cover border border-gray-200"
          />
        ) : (
          <div className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-300 text-gray-700 font-semibold border border-gray-200">
            {firstLetter}
          </div>
        )}
        <span className="font-medium text-gray-800">{name || "N/A"}</span>
      </div>
    )
  },
},
  {
    accessorKey: "billing_frequency",
    header: "Frequency",
    cell: ({ getValue }) => (
      <span className="capitalize">{getValue() || "N/A"}</span>
    ),
  },
  {
    accessorKey: "billing_type",
    header: "Type",
    cell: ({ getValue }) => (
      <span className="capitalize">{getValue() || "N/A"}</span>
    ),
  },
  {
    accessorKey: "cost",
    header: "Cost ($)",
    cell: ({ getValue }) => (
      <span>{Number(getValue() || 0).toFixed(2)}</span>
    ),
  },
  {
    accessorKey: "tax_percentage",
    header: "Tax %",
    cell: ({ getValue }) => <span>{getValue() || 0}</span>,
  },
  {
    accessorKey: "billing_date",
    header: "Billing Date",
    cell: ({ getValue }) => <span>{getValue() || "N/A"}</span>,
  },
  {
    accessorKey: "billing_due_days",
    header: "Due Days",
    cell: ({ getValue }) => <span>{getValue() || "N/A"}</span>,
  },
  {
    id: "action",
    header: "Action",
    cell: ({ row }) => {
      const billing = row.original
      const [openDialog, setOpenDialog] = useState(false)
      const [blockDialog, setBlockDialog] = useState(false)
      const [loading, setLoading] = useState(false)
      const navigate = useNavigate()

      const deleteBillMutation = useDeleteBill((page) => setPage(page))

      const companyName =
        typeof billing.company_name === "object"
          ? billing.company_name.name
          : billing.company_name
      const identifier = 'admin'
      const onEdit = () => {
        setOpenDialog(false)
        navigate({ to: `/${identifier}/billing/${billing.id}` })
      }

      const confirmDelete = async () => {
        setLoading(true)
        deleteBillMutation.mutate(billing.id, {
          onSuccess: () => {
            toast.success("Billing deleted successfully")
            setOpenDialog(false)
            setLoading(false)
          },
          onError: () => {
            toast.error("Failed to delete billing. Please try again.")
            setLoading(false)
          },
        })
      }

      const confirmBlock = async () => {
        setLoading(true)
        setTimeout(() => {
          toast.success(`Stopped invoice generation for ${companyName}`)
          setBlockDialog(false)
          setLoading(false)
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
            <PopoverContent className="w-[160px] p-0">
              <div className="flex flex-col">
                <div
                  className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 cursor-pointer"
                  onClick={onEdit}
                >
                  <Pencil className="w-4 h-4 text-gray-600" />
                  <span>Edit</span>
                </div>

                <div
                  className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => setOpenDialog(true)}
                >
                  <Trash2 className="w-4 h-4 text-gray-600" />
                  <span>Delete</span>
                </div>

                <div
                  className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => setBlockDialog(true)}
                >
                  <FileX className="w-4 h-4 text-gray-600" />
                  <span>Stop Invoice</span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Dialog open={openDialog} onOpenChange={setOpenDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Billing</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete <b>{companyName}</b> billing?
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

          <Dialog open={blockDialog} onOpenChange={setBlockDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Stop Invoice Generation</DialogTitle>
                <DialogDescription>
                  Stop future invoices for <b>{companyName}</b>?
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
                  onClick={confirmBlock}
                  disabled={loading}
                >
                  {loading ? "Processing..." : "Confirm"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )
    },
  },
]
