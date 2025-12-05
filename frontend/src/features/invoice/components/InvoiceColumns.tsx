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
import { useTranslation } from "react-i18next";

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

export const getInvoiceColumns = (t: any): ColumnDef<Invoice, any>[] => [
  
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
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("invoice.invoice_id")}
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
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("invoice.company_name")}
          <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="font-medium text-gray-700">{row.original.company_name}</div>
      ),
    },

    {
      accessorKey: "billing_frequency",
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("invoice.billing_frequency")}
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
      header: () => <div className="w-15 font-semibold">{t("invoice.total_cost")}</div>,
      cell: ({ row }) => {
        const total = Number(row.original.total_amount);
        return (
          <div className="font-semibold">
            ${total.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        );
      },
    },

    {
      accessorKey: "paid",
      header: () => <div className="w-15 font-semibold">{t("invoice.paid")}</div>,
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
      header: () => <div className="w-15 font-semibold">{t("invoice.due")}</div>,
      cell: ({ row }) => {
        const total = Number(row.original.total_amount);
        const paid = Number(row.original.paid_amount);
        const dueAmount = total - paid;

        return (
          <div className="font-semibold">
            $
            {dueAmount.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        );
      },
    },

    {
      accessorKey: "status",
      header: () => <div className="w-15 font-semibold">{t("invoice.status")}</div>,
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
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("invoice.payment_date")}
          <ArrowUpDown className="ml-1 h-4 w-4 text-gray-800" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="text-gray-600">{row.original.payment_date}</div>
      ),
    },

    {
      accessorKey: "due_date",
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="font-semibold flex items-center gap-1 hover:bg-transparent !p-0"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("invoice.due_date")}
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
      header: () => (
        <div className="text-center font-semibold">{t("common.action")}</div>
      ),
      cell: ({ row }) => {
        const invoice = row.original;
        const status = invoice.status;

        const [open, setOpen] = useState(false);
        const [confirmPDF, setConfirmPDF] = useState(false);
        const [confirmReminder, setConfirmReminder] = useState(false);
        const [loading, setLoading] = useState(false);

        const { user, company } = useAuth();
        const { mutate: downloadPDF, isPending: pdfLoading } = useDownloadInvoicePDF();

        const total = Number(invoice.total_amount);
        const paid = Number(invoice.paid_amount);
        const dueAmount = total - paid;

        const handleExport = () => {
          downloadPDF(invoice.id, {
            onSuccess: () => {
              toast.success(t("invoice.invoice_exported"));
              setConfirmPDF(false);
            },
            onError: () => {
              toast.error(t("invoice.invoice_export_failed"));
            },
          });
        };

        const handleReminder = async () => {
          try {
            setLoading(true);
            await sendInvoiceRemainder(invoice.id);

            toast.success(`${t("invoice.remainder_to_invoice")} INV-${invoice.id}`);
            setConfirmReminder(false);
          } catch (err) {
            toast.error(t("invoice.failed_to_send_reminder"));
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

              <PopoverContent className="absolute right-0 w-[200px] p-0">
                <div className="flex flex-col">
                  {/* Export PDF */}
                  <div
                    className={`flex items-center gap-3 px-4 py-2 
                      ${status === "paid" ? "cursor-pointer hover:bg-[#F3F4F8]" : "opacity-50 cursor-not-allowed"}`}
                    onClick={(e) => {
                      if (status !== "paid") return;
                      e.stopPropagation();
                      setConfirmPDF(true);
                    }}
                  >
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground font-semibold">
                      {pdfLoading ? t("common.exporting") : t("invoice.export_pdf")}
                    </span>
                  </div>

                  {/* Send Reminder + Add Payment */}
                  {(user?.is_master_admin || company?.crm_type === "admin") &&
                    status !== "paid" && (
                      <>
                        <div
                          className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-[#F3F4F8]"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmReminder(true);
                          }}
                        >
                          <Bell className="h-5 w-5 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground font-semibold">
                            {t("invoice.send_reminder")}
                          </span>
                        </div>

                        <div
                          className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-[#F3F4F8]"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpen(true);
                          }}
                        >
                          <PlusCircle className="h-5 w-5 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground font-semibold">
                            {t("invoice.add_payment")}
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
              clientName={`INV-${invoice.id}`}
              invoiceID={invoice.id}
              companyID={invoice.company_id}
              totalAmount={dueAmount}
            />

            {/* Confirm PDF Dialog */}
            <Dialog open={confirmPDF} onOpenChange={setConfirmPDF}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t("invoice.export_as_pdf")}</DialogTitle>
                  <DialogDescription>
                    {t("invoice.about_export_invoice")}{" "}
                    <strong>{invoice.id}</strong> {t("invoice.as_a_pdf")}
                  </DialogDescription>
                </DialogHeader>

                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">{t("common.cancel")}</Button>
                  </DialogClose>

                  <Button onClick={handleExport}>
                    {t("common.confirm")}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Confirm Reminder Dialog */}
            <Dialog open={confirmReminder} onOpenChange={setConfirmReminder}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t("invoice.send_reminder")}</DialogTitle>
                  <DialogDescription>
                    {t("invoice.send_payment_reminder")}{" "}
                    <strong>INV-{invoice.id}</strong>.
                  </DialogDescription>
                </DialogHeader>

                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">{t("common.cancel")}</Button>
                  </DialogClose>

                  <Button onClick={handleReminder}>
                    {loading ? t("common.sending") : t("common.confirm")}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        );
      },
      enableSorting: false,
      enableHiding: false,
    },
  ]
