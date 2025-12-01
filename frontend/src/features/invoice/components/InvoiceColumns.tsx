import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { FileText, Bell, PlusCircle, MoreVertical, ArrowUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import dayjs from "dayjs";

// import { Checkbox } from "@/components/ui/checkbox"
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
import { sendInvoiceRemainder } from "../api/invoice"
import { useAuth } from "@/context/AuthContext"
import { useDownloadInvoicePDF } from "../hooks/useInvoice"

export interface Invoice {
  id: number
  company_id: number
  company_name:string
  billing_frequency: string
  total_amount: string
  tax_percentage:string
  status: string
  payment_date: string
  paid_amount:string
  due_date:string
}

export const getInvoiceColumns = (): ColumnDef<Invoice, any>[] => [
  // {
  //   id: "select",
  //   header: ({ table }) => (
  //     <div className="flex w-12 items-center justify-center">
  //       <Checkbox
  //         checked={
  //           table.getIsAllPageRowsSelected() ||
  //           (table.getIsSomePageRowsSelected() && "indeterminate")
  //         }
  //         onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
  //         onClick={(e) => e.stopPropagation()}
  //         className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
  //       />
  //     </div>
  //   ),
  //   cell: ({ row }) => (
  //     <div className="flex w-12 items-center justify-center">
  //       <Checkbox
  //         checked={row.getIsSelected()}
  //         onCheckedChange={(value) => row.toggleSelected(!!value)}
  //         onClick={(e) => e.stopPropagation()}
  //         className="scale-125 border-[1.5px] border-gray-300 bg-white shadow-none"
  //       />
  //     </div>
  //   ),
  //   enableSorting: false,
  //   enableHiding: false,
  //   size: 50,
  // },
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
    accessorKey: "company_name",
    header: ({column}) => (
    <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
          column.toggleSorting(column.getIsSorted() === "asc")
        }
          >
          Companies
            <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
          </Button>
    ),
    cell: ({ row }) => (
      <div className="font-medium text-gray-700">{row.original.company_name}</div>
    ),
  },
  {
    accessorKey: "billing_frequency",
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
     <div className="text-gray-600 capitalize">
      {row.original.billing_frequency ?? "-"}
     </div>

    ),
  },
  {
    accessorKey: "total_amount",
    header: () => <div className="w-15 font-semibold">Total Cost</div>,
      cell: ({ row }) => {
      // Convert string to numbers
      const total = Number(row.original.total_amount);
      return (
        <div className="font-semibold">
          ${total.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2,})}
        </div>
      );
    },

  },
{
  accessorKey: "paid",
  header: () => <div className="w-15 font-semibold">Paid</div>,
  cell: ({ row }) => {
    const paidAmount = Number(row.original.paid_amount || 0);

    return (
      <div className="font-semibold text-green-600">
        $
        {paidAmount.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </div>
    );
  },
},

  {
    accessorKey: "due",
    header: () => <div className="w-15 font-semibold">Due</div>,
    cell: ({ row }) => {
      // Convert string to numbers
        const total = Number(row.original.total_amount);
     
      const PaidTotal = Number(row.original.paid_amount);
      const dueAmount = total - PaidTotal

      return (
        <div className="font-semibold">
          ${dueAmount.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2,})}
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: () => <div className="w-15 font-semibold">Status</div>,
    cell: ({ row }) => {
  const status = row.original.status; // 'paid', 'unpaid', etc.


     const statusLabelMap: Record<string, keyof typeof colorMap> = {
        paid: "Paid",
        unpaid: "Pending",
        partially_paid: "Partially Paid", // ✅
        overdue: "Overdue",
      };

      const colorMap = {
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
        "Partially Paid": { // ✅ Added
          bg: "bg-blue-100",
          text: "text-blue-700",
          dot: "bg-blue-500",
        },
        Overdue: {
          bg: "bg-red-100",
          text: "text-red-700",
          dot: "bg-red-500",
        },
      };
      const uiStatus = statusLabelMap[status] ?? "Pending";
      const colors = colorMap[uiStatus] ?? colorMap["Pending"];

      return (
        <div
          className={`flex items-center justify-center max-w-[120px] capitalize gap-2 px-2 py-1 ${colors.bg} ${colors.text} rounded-sm text-sm font-semibold`}
        >
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${colors.dot}`} />
          <div className="truncate">{uiStatus}</div>
        </div>
      )
    },
  },
  {
    accessorKey: "payment_date",
    header: ({column}) =>
       (
       <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          >
          Paid Date
            <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
          </Button>

    ),
    cell: ({ row }) => (
      <div className="text-gray-600">{row.original.payment_date}</div>
    ),
  },
  {
    accessorKey: "due_date",
    header: ({column}) =>
       (
       <Button
        variant="ghost"
        className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0 !px-0 !py-0 "
        onClick={() =>
              column.toggleSorting(column.getIsSorted() === "asc")
            }
          >
          Due Date
            <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
          </Button>

    ),
 cell: ({ row }) => (
  <div className="text-gray-600">
    {dayjs(row.original.due_date).format("MM/DD/YYYY")}
  </div>
),

  },
  
  {
    id: "action",
    header: () => <div className="text-center font-semibold">Action</div>,
    cell: ({ row }) => {
      const invoice = row.original
       const status = row.original.status; 
      const [open, setOpen] = useState(false)
      const [confirmPDF, setConfirmPDF] = useState(false)
      const [confirmReminder, setConfirmReminder] = useState(false)
      const [loading, setLoading] = useState(false)
      const { user, company } = useAuth()
      const { mutate: downloadPDF, isPending: pdfLoading } = useDownloadInvoicePDF();
      const toalpaidAmount = Number(invoice.total_amount);
      const paidAmount = Number(invoice.paid_amount);

      // Calculate due amount
      const duetotalAmount = toalpaidAmount - paidAmount;
      const handleExport = async () => {
        if (!invoice?.id) return;

        downloadPDF(invoice.id, {
          onSuccess: () => {
            toast.success(`Invoice exported as PDF successfully`, {
              duration: 3000,
            });
            setConfirmPDF(false);
          },
          onError: () => {
            toast.error("Failed to export PDF. Please try again.", {
              duration: 3000,
            });
          }
        });
      };

    const handleReminder = async () => {
    if (!invoice?.id) return;

    try {
      setLoading(true);

      await sendInvoiceRemainder(invoice.id);

      toast.success(`Reminder sent to invoice #INV-${invoice.id}`, {
        duration: 3000,
      });
      
      setConfirmReminder(false);
    } catch (error) {
      console.error("Failed to send reminder:", error);
      toast.error("Failed to send reminder. Please try again.", {
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

      return (
        <div className="flex justify-center">
          <Popover>
            <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button size="icon" variant="ghost">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="absolute right-0 h-auto w-[200px] p-0">
              <div className="flex flex-col">
                <div
                  className={`flex items-center gap-3 px-4 py-2 
                    ${status === "paid" ? "cursor-pointer hover:bg-[#F3F4F8]" : "opacity-50 cursor-not-allowed"}`}
                  onClick={(e) => {
                    if (status !== "paid") return;
                    e.stopPropagation();
                    setConfirmPDF(true);
                  }}
                >
                  <FileText className="text-muted-foreground h-5 w-5" />
                  <span className="text-sm text-muted-foreground font-semibold">
                    {pdfLoading ? "Exporting..." : "Export as PDF"}
                  </span>
                </div>

               {/* { status !=='paid' && <div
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
               }

               { status !=='paid' &&  <div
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
                } */}
                {(user?.is_master_admin || company?.crm_type === "admin") && status !== 'paid' && (
                  <>
                    <div
                      className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-[#F3F4F8]"
                      onClick={(e) => {
                        e.stopPropagation()
                        setConfirmReminder(true)
                      }}
                    >
                      <Bell className="text-muted-foreground h-5 w-5" />
                      <span className="text-sm text-muted-foreground font-semibold">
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
                      <span className="text-sm text-muted-foreground font-semibold">
                        Add Payment
                      </span>
                    </div>
                  </>
                  )}
              </div>
            </PopoverContent>
          </Popover>

          {/* Add Payment Modal */}
          <InvoiceAddPaymentModal
            open={open}
            onClose={() => setOpen(false)}
            clientName={"INV-"+invoice.id}
            invoiceID={invoice.id}
            companyID={invoice.company_id}
            totalAmount={duetotalAmount}
          />

          {/* Confirm Export Dialog */}
          <Dialog open={confirmPDF} onOpenChange={setConfirmPDF}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Export as PDF?</DialogTitle>
                <DialogDescription>
                  You are about to export the invoice for{" "}
                  <strong>{invoice.id}</strong> as a PDF.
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
                  <strong> INV-{invoice.id}</strong>.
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
