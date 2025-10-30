import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { FileText, Bell, PlusCircle, MoreVertical, ArrowUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import InvoiceAddPaymentModal from "./InvoiceAddPaymentModal"

export interface Invoice {
  id: number
  client: string
  type: string
  frequency: string
  total: string
  paid: string
  due: string
  createdDate: string
  billDate: string
  dueDate: string
  status: string
  paymentDate: string
}

export const getInvoiceColumns = (): ColumnDef<Invoice, any>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <div className="flex w-12 items-center justify-center">
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          onClick={(e) => e.stopPropagation()}
          className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
        />
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex w-12 items-center justify-center">
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          onClick={(e) => e.stopPropagation()}
          className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
    size: 50,
  },
  {
    accessorKey: "id",
    header: ({column}) => 
     (
       <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          >
          Invoice ID
            <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
          </Button>

    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 flex items-center justify-center bg-gray-50 border border-gray-200 rounded-full">
          <FileText className="w-4 h-4 text-gray-600" />
        </div>
        <span className="font-medium text-gray-800">INV-{row.original.id}</span>
      </div>
    ),
  },
  {
    accessorKey: "client",
    header: ({column}) => (
    <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          >
          Client
            <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
          </Button>
    ),
    cell: ({ row }) => (
      <div className="font-medium text-gray-700">{row.original.client}</div>
    ),
  },
  {
    accessorKey: "type",
    header: () => <div className="w-32 font-semibold">Type</div>,
    cell: ({ row }) => <div className="text-gray-600">{row.original.type}</div>,
  },
  {
    accessorKey: "frequency",
    header: ({column}) => (
       <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          >
          Frequency
            <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
          </Button>

    ),
    cell: ({ row }) => (
      <div className="text-gray-600">{row.original.frequency}</div>
    ),
  },
  {
    accessorKey: "total",
    header: () => <div className="w-28 font-semibold">$Total</div>,
    cell: ({ row }) => (
      <div className="font-semibold">{row.original.total}</div>
    ),
  },
  {
    accessorKey: "paid",
    header: () => <div className="w-28 font-semibold">$Paid</div>,
    cell: ({ row }) => (
      <div className="font-semibold text-green-600">{row.original.paid}</div>
    ),
  },
  {
    accessorKey: "due",
    header: () => <div className="w-28 font-semibold">$Due</div>,
    cell: ({ row }) => (
      <div className="font-semibold text-red-600">{row.original.due}</div>
    ),
  },
  {
    accessorKey: "status",
    header: () => <div className="w-24 font-semibold">Status</div>,
    cell: ({ row }) => {
      const status = row.original.status as "Paid" | "Pending" | "Overdue"

      // Define color mapping
      const colorMap: Record<
        "Paid" | "Pending" | "Overdue",
        { bg: string; text: string; dot: string }
      > = {
        Paid: {
          bg: "bg-green-100",
          text: "text-green-700",
          dot: "bg-green-500",
        },
        Pending: {
          bg: "bg-yellow-100",
          text: "text-yellow-700",
          dot: "bg-yellow-500",
        },
        Overdue: {
          bg: "bg-red-100",
          text: "text-red-700",
          dot: "bg-red-500",
        },
      }

      const colors = colorMap[status] || colorMap.Overdue

      return (
        <div
          className={`flex items-center justify-center capitalize gap-2 p-1 ${colors.bg} ${colors.text} rounded-sm text-sm font-semibold`}
        >
          <span className={`w-2 h-2 rounded-full ${colors.dot}`} />
          {status}
        </div>
      )
    },
  },
  {
    accessorKey: "paymentDate",
    header: ({column}) =>
       (
       <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          >
          Payment Date
            <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
          </Button>

    ),
    cell: ({ row }) => (
      <div className="text-gray-600">{row.original.paymentDate}</div>
    ),
  },
  {
    id: "action",
    header: () => <div className="text-center font-semibold">Action</div>,
    cell: ({ row }) => {
      const invoice = row.original
      const [open, setOpen] = useState(false)
      const [confirmPDF, setConfirmPDF] = useState(false)
      const [confirmReminder, setConfirmReminder] = useState(false)
      const [loading, setLoading] = useState(false)

      const handleExport = async () => {
        setLoading(true)
        setTimeout(() => {
          toast.success(`Invoice exported as PDF successfully`, {
            duration: 3000,
          })
          setLoading(false)
          setConfirmPDF(false)
        }, 1000)
      }

      const handleReminder = async () => {
        setLoading(true)
        setTimeout(() => {
          toast.success(`Reminder sent to ${invoice.client}`, {
            duration: 3000,
          })
          setLoading(false)
          setConfirmReminder(false)
        }, 1000)
      }

      return (
        <div className="flex justify-center">
          <Popover>
            <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button size="icon" variant="ghost">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="absolute right-0 h-auto w-[210px] p-0">
              <div className="flex flex-col">
                <div
                  className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-[#F3F4F8]"
                  onClick={(e) => {
                    e.stopPropagation()
                    setConfirmPDF(true)
                  }}
                >
                  <FileText className="text-muted-foreground h-5 w-5" />
                  <span className="text-sm text-muted-foreground font-bold">
                    Export as PDF
                  </span>
                </div>

                <div
                  className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-[#F3F4F8]"
                  onClick={(e) => {
                    e.stopPropagation()
                    setConfirmReminder(true)
                  }}
                >
                  <Bell className="text-muted-foreground h-5 w-5" />
                  <span className="text-sm text-muted-foreground font-bold">
                    Send Reminder
                  </span>
                </div>

                <div
                  className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-[#F3F4F8]"
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpen(true)
                  }}
                >
                  <PlusCircle className="text-muted-foreground h-5 w-5" />
                  <span className="text-sm text-muted-foreground font-bold">
                    Add Payment
                  </span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* Add Payment Modal */}
          <InvoiceAddPaymentModal
            open={open}
            onClose={() => setOpen(false)}
            clientName={invoice.client}
          />

          {/* Confirm Export Dialog */}
          <Dialog open={confirmPDF} onOpenChange={setConfirmPDF}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Export as PDF?</DialogTitle>
                <DialogDescription>
                  You are about to export the invoice for{" "}
                  <strong>{invoice.client}</strong> as a PDF.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={loading}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  onClick={handleExport}
                  disabled={loading}
                  variant="default"
                >
                  {loading ? "Exporting..." : "Confirm"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Confirm Reminder Dialog */}
          <Dialog open={confirmReminder} onOpenChange={setConfirmReminder}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Send Reminder?</DialogTitle>
                <DialogDescription>
                  You are about to send a payment reminder to{" "}
                  <strong>{invoice.client}</strong>.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={loading}>
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  onClick={handleReminder}
                  disabled={loading}
                  variant="default"
                >
                  {loading ? "Sending..." : "Confirm"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )
    },
    enableSorting: false,
    enableHiding: false,
  },
]
