import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { FileText, Bell, PlusCircle, MoreVertical } from "lucide-react"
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
    header: () => <div className="w-20 font-semibold">Invoice#</div>,
    cell: ({ row }) => <div>{row.original.id}</div>,
  },
  {
    accessorKey: "client",
    header: () => <div className="w-48 font-semibold">Client</div>,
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
    header: () => <div className="w-28 font-semibold">Frequency</div>,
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
    cell: ({ row }) => (
      <div
        className={`py-1 rounded-full text-sm font-semibold text-center ${
          row.original.status === "Paid"
            ? "bg-green-100 text-green-700"
            : row.original.status === "Pending"
            ? "bg-yellow-100 text-yellow-700"
            : "bg-red-100 text-red-700"
        }`}
      >
        {row.original.status}
      </div>
    ),
  },
  {
    accessorKey: "paymentDate",
    header: () => <div className="w-32 font-semibold">Payment Date</div>,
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
