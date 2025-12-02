import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { ColumnDef } from "@tanstack/react-table"
import { FileX, MoreVertical, Pencil, Trash2, ArrowUpDown } from "lucide-react"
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
import { useDeleteBill, useResumeInvoice, useStopInvoice } from "../hooks/useBilling"
// import { Checkbox } from "@/components/ui/checkbox"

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
  stop_generating_invoice: number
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

export const getBillingColumns = (
  { setPage }: { setPage: (page: number) => void }
): ColumnDef<Billing, any>[] => [
  // {
  //   id: 'select',
  //   header: ({ table }) => (
  //     <Checkbox
  //       checked={
  //         table.getIsAllPageRowsSelected() ||
  //         (table.getIsSomePageRowsSelected() && 'indeterminate')
  //       }
  //       onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
  //       aria-label="Select all"
  //       className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
  //     />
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
  {
    accessorKey: "company_name",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="!p-0 h-auto font-semibold flex items-center gap-1 hover:bg-transparent"
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        Companies
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    enableSorting: true,
    cell: ({ row }) => {
      const navigate = useNavigate()
      const company = row.original.company_name
      const name = typeof company === "object" ? company.name : company
      const logo =
        typeof company === "object" && company.logo ? company.logo : null
      const identifier = "admin"
      const onCompanyClick = () => {
        navigate({ to: `/${identifier}/billing/${row.original.id}` })
      }

      const colorIndex = row.index % avatarPalette.length
      const { bg, text } = avatarPalette[colorIndex]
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
            <div
              className="w-8 h-8 flex items-center justify-center rounded-full font-semibold border border-gray-200"
              style={{ backgroundColor: bg, color: text }}
            >
              {firstLetter}
            </div>
          )}
          <span className="font-medium text-gray-800 capitalize">{name || "N/A"}</span>
        </div>
      )
    },
  },

  // ✅ Frequency (sortable)
  {
    accessorKey: "billing_frequency",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="!p-0 h-auto font-semibold flex items-center gap-1 hover:bg-transparent"
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        Frequency
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="capitalize">{getValue() || "N/A"}</span>
    ),
  },

  // ✅ Type (sortable)
  {
    accessorKey: "billing_type",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="!p-0 h-auto font-semibold flex items-center gap-1 hover:bg-transparent"
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        Type
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="capitalize">{getValue() || "N/A"}</span>
    ),
  },

  // ✅ Cost (sortable)
  {
    accessorKey: "cost",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="!p-0 h-auto font-semibold flex items-center gap-1 hover:bg-transparent"
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        Cost
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    enableSorting: true,
    cell: ({ getValue }) => (
      <span>${Number(getValue() || 0).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2,})}</span>
    ),
  },

  // ✅ Tax % (not sortable)
  {
    accessorKey: "tax_percentage",
    header: () => <span className="font-semibold">Tax %</span>,
    cell: ({ getValue }) => <span>{getValue() || 0}</span>,
  },
{
    accessorKey: "total",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="!p-0 h-auto font-semibold flex items-center gap-1 hover:bg-transparent"
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        Total
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    enableSorting: true,
    cell: ({ getValue }) => (
      <span>${Number(getValue() || 0).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2,})
 }</span>
    ),
  },
  // ✅ Billing Date (sortable)
  {
    accessorKey: "billing_date",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="!p-0 h-auto font-semibold flex items-center gap-1 hover:bg-transparent"
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        Billing Date
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    enableSorting: true,
    cell: ({ getValue }) => <span>{getValue() || "N/A"}</span>,
  },

  // ✅ Due Days (sortable)
  {
    accessorKey: "billing_due_days",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="!p-0 h-auto font-semibold flex items-center gap-1 hover:bg-transparent"
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
      >
        Due Days
        <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
      </Button>
    ),
    enableSorting: true,
    cell: ({ getValue }) => <span>{getValue() || "N/A"}</span>,
  },
  // ✅ Action (no sorting)
  {
  id: "action",
  header: () => <span className="font-semibold">Action</span>,
  enableSorting: false,
  cell: ({ row }) => {
    const billing = row.original;

    const [openDialog, setOpenDialog] = useState(false);
    const [blockDialog, setBlockDialog] = useState(false);
    const [loading, setLoading] = useState(false);
    const [isStopped, setIsStopped] = useState(Number(billing.stop_generating_invoice) === 1);

    const navigate = useNavigate();
    const deleteBillMutation = useDeleteBill((page) => setPage(page));
    const stopInvoiceMutation = useStopInvoice();
    const resumeInvoiceMutation = useResumeInvoice();

    const companyName = typeof billing.company_name === "object" 
      ? billing.company_name.name 
      : billing.company_name;

    const identifier = "admin";

    const onEdit = () => {
      setOpenDialog(false);
      navigate({ to: `/${identifier}/billing/${billing.id}` });
    };

    const confirmDelete = () => {
      setLoading(true);
      deleteBillMutation.mutate(billing.id, {
        onSuccess: () => {

          setOpenDialog(false);
          setLoading(false);
        },
        onError: () => {
          setLoading(false);
        },
      });
    };

    const toggleInvoiceStatus = () => {
      setLoading(true);
      const mutation = isStopped ? resumeInvoiceMutation : stopInvoiceMutation;
      mutation.mutate(billing.id, {
        onSuccess: (response) => {
          const updatedStatus = response?.data?.data?.stop_generating_invoice ?? 0;
          setIsStopped(updatedStatus === 1);
          setBlockDialog(false);
          setLoading(false);
        },
        onError: () => {
          setLoading(false);
        },
      });
    };

    return (
      <>
        {/* Action Popover */}
        <Popover>
          <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
            <Button size="icon" variant="ghost">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </PopoverTrigger>

          <PopoverContent className="w-[160px] p-0">
            <div className="flex flex-col">
              {/* Edit */}
              <div className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 cursor-pointer" onClick={onEdit}>
                <Pencil className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-semibold text-muted-foreground">Edit</span>
              </div>

              {/* Delete */}
              <div className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 cursor-pointer" onClick={() => setOpenDialog(true)}>
                <Trash2 className="w-5 h-5 text-muted-foreground" />
                <span className="text-sm font-semibold text-muted-foreground">Delete</span>
              </div>

              {/* Stop / Resume */}
              <div className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 cursor-pointer" onClick={() => setBlockDialog(true)}>
                <FileX className="w-5 h-5 text-muted-foreground" />
                <span className="text-sm font-semibold text-muted-foreground">
                  {isStopped ? "Start Invoice" : "Stop Invoice"}
                </span>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* Delete Dialog */}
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
                <Button variant="outline" disabled={loading}>Cancel</Button>
              </DialogClose>
              <Button variant="destructive" onClick={confirmDelete} disabled={loading}>
                {loading ? "Deleting..." : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Stop / Resume Dialog */}
        <Dialog open={blockDialog} onOpenChange={setBlockDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{isStopped ? "Start Invoice" : "Stop Invoice"}</DialogTitle>
              <DialogDescription>
                {isStopped ? (
                    <>Are you sure you want to start invoice generation for <b>{companyName}</b>?</>
                  ) : (
                    <>Are you sure you want to stop invoice generation for <b>{companyName}</b>?</>
                  )}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" disabled={loading}>Cancel</Button>
              </DialogClose>
              <Button variant={isStopped ? "default" : "destructive"} onClick={toggleInvoiceStatus} disabled={loading}>
                {loading ? "Processing..." : "Confirm"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  },
}

]
