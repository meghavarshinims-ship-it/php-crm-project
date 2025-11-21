import React, { useEffect } from "react"
import { useForm, useWatch } from "react-hook-form"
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
import { useCreatePayment } from "../hooks/useInvoice"
import { AlertCircle } from "lucide-react"


const paymentSchema = z.object({
  payment_date: z.date({ required_error: "Payment Date is required" }),
  payment_method: z.string().nonempty("Payment Mode is required"),
  transaction_id: z.string().nonempty("Transaction ID is required"),
  amount: z.string().nonempty("Amount Paid is required"),
  status: z.string().nonempty("Invoice Status is required"),
  notes: z.string().optional(),
  invoice_id: z.number().optional(),
  company_id: z.number().optional(),
})

type PaymentFormValues = z.infer<typeof paymentSchema>

interface AddPaymentModalProps {
  open: boolean
  onClose: () => void
  clientName: string
  totalAmount: number
  invoiceID:number
  companyID:number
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
 //invoiceStatus { label: "Pending", value: "pending" },
]

  

const InvoiceAddPaymentModal: React.FC<AddPaymentModalProps> = ({
  open,
  onClose,
  clientName,
  invoiceID,
  companyID,
  totalAmount
}) => {

  const enhancedSchema = paymentSchema.extend({
    amount: z
      .string()
      .nonempty("Amount Paid is required")
      .refine((val) => Number(val) > 0, "Amount must be greater than 0")
      .refine(
        (val) => Number(val) <= totalAmount,
        `Amount cannot be greater than $${totalAmount}`
      ),
  })

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(enhancedSchema),
    defaultValues: {
      payment_date: new Date(),
      payment_method: "",
      transaction_id: "",
      amount: totalAmount.toString(),
      status: totalAmount <= 0 ? "paid" : "partially_paid",
      notes: "",
      company_id: companyID,
      invoice_id:invoiceID
    },
  })
  useEffect(() => {
    if (!open) return;
    form.setValue("amount", totalAmount.toString());
    const initialStatus = totalAmount <= 0 ? "paid" : "partially_paid";
    form.setValue("status", initialStatus);
  }, [open, totalAmount, form]);
  const watchedAmount = useWatch({
    control: form.control,
    name: "amount",
  });

  useEffect(() => {
    if (!open) return;
    const typedAmount = Number(watchedAmount || 0);
    const status = typedAmount >= totalAmount ? "paid" : "partially_paid";
    if (form.getValues("status") !== status) {
      form.setValue("status", status);
    }
  }, [watchedAmount, totalAmount, open, form]);




  const createPayment = useCreatePayment();

 const handleSubmit = async (data: PaymentFormValues) => {
  try {
    await createPayment.mutateAsync(data); 
    form.reset();
    onClose();
  } catch (error) {
    console.error(error);
  }
};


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
              name="payment_date"
              render={() => (
                <FormItem>
                  <FormLabel className="gap-1">
                    Payment Date <span className="text-red-500">*</span>
                  </FormLabel>
                  <div
                    className={`${
                      form.formState.errors.payment_date ? "border border-red-500 rounded-md" : ""
                    }`}
                  >
                    <FormDatePicker
                      name="payment_date"
                      placeholder="Select Payment Date"
                      control={form.control}
                    />
                  </div>
                 {form.formState.errors.payment_date && (
                    <div className="flex items-center gap-1 text-red-500">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      <FormMessage className="text-xs"/>
                    </div>
                  )}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="payment_method"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="gap-1">
                    Payment Mode <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value ?? ""}
                    >
                      <SelectTrigger
                        className={`w-full ${
                          form.formState.errors.payment_method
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
                  {form.formState.errors.payment_method && (
                    <div className="flex items-center gap-1 text-red-500">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      <FormMessage className="text-xs"/>
                    </div>
                  )}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="transaction_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="gap-1">
                    Transaction ID <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter Transaction ID"
                      className={`${
                        form.formState.errors.transaction_id
                          ? "border-red-500"
                          : ""
                      }`}
                      {...field}
                    />
                  </FormControl>
                  {form.formState.errors.transaction_id && (
                    <div className="flex items-center gap-1 text-red-500">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      <FormMessage className="text-xs"/>
                    </div>
                  )}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="gap-1">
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
                        className={`pl-7 ${form.formState.errors.amount
                            ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20 focus-visible:ring-[3px]"
                            : ""
                        }`}
                        {...field}
                      />
                    </div>
                  </FormControl>
                  {form.formState.errors.amount && (
                    <div className="flex items-center gap-1 text-red-500">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      <FormMessage className="text-xs"/>
                    </div>
                  )}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="gap-1">
                    Invoice Status <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value ?? ""}
                    >
                      <SelectTrigger
                        className={`w-full ${
                          form.formState.errors.status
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
                  {form.formState.errors.status && (
                    <div className="flex items-center gap-1 text-red-500">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      <FormMessage className="text-xs"/>
                    </div>
                  )}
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
              {form.formState.isSubmitting ? "Submitting..." : "Submit"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

export default InvoiceAddPaymentModal
