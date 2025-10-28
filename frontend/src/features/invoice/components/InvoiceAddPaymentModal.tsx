import React from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { FormDatePicker } from "../components/DatePicker"

const paymentSchema = z.object({
  paymentDate: z.date({ required_error: "Payment Date is required" }),
  paymentMode: z.string().nonempty("Payment Mode is required"),
  transactionId: z.string().nonempty("Transaction ID is required"),
  amountPaid: z
    .string()
    .nonempty("Amount Paid is required")
    .refine((val) => Number(val) > 0, "Amount must be greater than 0"),
  invoiceStatus: z.string().nonempty("Invoice Status is required"),
  notes: z.string().optional(),
})

type PaymentFormValues = z.infer<typeof paymentSchema>

interface AddPaymentModalProps {
  open: boolean
  onClose: () => void
  clientName: string
  onSave?: (data: PaymentFormValues) => void
}

const paymentModes = [
  { label: "Cash", value: "cash" },
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "UPI", value: "upi" },
  { label: "Cheque", value: "cheque" },
]

const invoiceStatuses = [
  { label: "Paid", value: "paid" },
  { label: "Partially Paid", value: "partially_paid" },
  { label: "Pending", value: "pending" },
]

const InvoiceAddPaymentModal: React.FC<AddPaymentModalProps> = ({
  open,
  onClose,
  clientName,
  onSave,
}) => {
  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      paymentDate: undefined,
      paymentMode: "",
      transactionId: "",
      amountPaid: "",
      invoiceStatus: "",
      notes: "",
    },
  })

  const handleSubmit = (data: PaymentFormValues) => {
    onSave?.(data)
    alert(
      `✅ Payment of ₹${data.amountPaid} for ${clientName} via ${data.paymentMode} (${data.invoiceStatus})`
    )
    form.reset()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[480px] max-h-[100vh] p-0 overflow-hidden rounded-xl">
        <DialogHeader className="px-6 pt-5 pb-2 border-b">
          <DialogTitle className="text-lg font-semibold">
            Add Payment for {clientName}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            id="paymentForm"
            onSubmit={form.handleSubmit(handleSubmit)}
            className="max-h-[calc(100vh-160px)] overflow-y-auto px-6 py-5 space-y-5"
          >
            <FormField
              control={form.control}
              name="paymentDate"
              render={() => (
                <FormItem>
                  <FormLabel>
                    Payment Date <span className="text-red-500">*</span>
                  </FormLabel>
                  <div
                    className={`${
                      form.formState.errors.paymentDate ? "border border-red-500 rounded-md" : ""
                    }`}
                  >
                    <FormDatePicker
                      name="paymentDate"
                      placeholder="Select Payment Date"
                      control={form.control}
                    />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="paymentMode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Payment Mode <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value ?? ""}
                    >
                      <SelectTrigger
                        className={`w-full ${
                          form.formState.errors.paymentMode
                            ? "border-red-500"
                            : ""
                        }`}
                      >
                        <SelectValue placeholder="Select Payment Mode" />
                      </SelectTrigger>
                      <SelectContent>
                        {paymentModes.map((mode) => (
                          <SelectItem key={mode.value} value={mode.value}>
                            {mode.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="transactionId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Transaction ID <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter Transaction ID"
                      className={`${
                        form.formState.errors.transactionId
                          ? "border-red-500"
                          : ""
                      }`}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="amountPaid"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Amount Paid <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                        $
                      </span>
                      <Input
                        type="number"
                        placeholder="Enter amount paid"
                        className={`pl-7 ${
                          form.formState.errors.amountPaid
                            ? "border-red-500"
                            : ""
                        }`}
                        {...field}
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="invoiceStatus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Invoice Status <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value ?? ""}
                    >
                      <SelectTrigger
                        className={`w-full ${
                          form.formState.errors.invoiceStatus
                            ? "border-red-500"
                            : ""
                        }`}
                      >
                        <SelectValue placeholder="Select Invoice Status" />
                      </SelectTrigger>
                      <SelectContent>
                        {invoiceStatuses.map((status) => (
                          <SelectItem key={status.value} value={status.value}>
                            {status.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes / Comments</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter any remarks or comments..."
                      rows={3}
                      className={`${
                        form.formState.errors.notes ? "border-red-500" : ""
                      }`}
                      {...field}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </form>

          <DialogFooter className="sticky bottom-0 z-10 flex justify-end gap-3 border-t bg-white px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                form.reset()
                onClose()
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="paymentForm"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? "Saving..." : "Save Payment"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

export default InvoiceAddPaymentModal
