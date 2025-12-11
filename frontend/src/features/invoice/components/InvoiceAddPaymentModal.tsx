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
import { useTranslation } from "react-i18next"

type PaymentFormValues = {
  payment_date: Date
  payment_method: string
  transaction_id: string
  amount: string
  status: string
  notes?: string
  invoice_id?: number
  company_id?: number
}

interface AddPaymentModalProps {
  open: boolean
  onClose: () => void
  clientName: string
  totalAmount: number
  invoiceID: number
  companyID: number
}

const InvoiceAddPaymentModal: React.FC<AddPaymentModalProps> = ({
  open,
  onClose,
  clientName,
  invoiceID,
  companyID,
  totalAmount
}) => {
  const { t } = useTranslation()

  // Payment modes with translations
  const paymentModes = [
    { label: t('payment.payment_modes.cash'), value: "cash" },
    { label: t('payment.payment_modes.bank_transfer'), value: "bank_transfer" },
    { label: t('payment.payment_modes.upi'), value: "upi" },
    { label: t('payment.payment_modes.cheque'), value: "cheque" },
  ]

  // Invoice statuses with translations
  const invoiceStatuses = [
    { label: t('payment.invoice_statuses.paid'), value: "paid" },
    { label: t('payment.invoice_statuses.partially_paid'), value: "partially_paid" },
  ]

  // Validation schema with translations
  const paymentSchema = z.object({
    payment_date: z.date({ required_error: t('payment.validation.payment_date_required') }),
    payment_method: z.string().nonempty(t('payment.validation.payment_mode_required')),
    transaction_id: z.string().nonempty(t('payment.validation.transaction_id_required')),
    amount: z.string().nonempty(t('payment.validation.amount_required')),
    status: z.string().nonempty(t('payment.validation.invoice_status_required')),
    notes: z.string().optional(),
    invoice_id: z.number().optional(),
    company_id: z.number().optional(),
  })

  const enhancedSchema = paymentSchema.extend({
    amount: z
      .string()
      .nonempty(t('payment.validation.amount_required'))
      .refine((val) => Number(val) > 0, t('payment.validation.amount_greater_than_zero'))
      .refine(
        (val) => Number(val) <= totalAmount,
        t('payment.validation.amount_cannot_exceed', { amount: totalAmount })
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
      invoice_id: invoiceID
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
            {t('payment.add_payment_for', { clientName })}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            id="paymentForm"
            onSubmit={form.handleSubmit(handleSubmit)}
            className="max-h-[calc(100vh-160px)] overflow-y-auto px-6 py-5 space-y-5"
          >
            {/* Payment Date */}
            <FormField
              control={form.control}
              name="payment_date"
              render={() => (
                <FormItem>
                  <FormLabel className="gap-1">
                    {t('payment.fields.payment_date')} <span className="text-red-500">*</span>
                  </FormLabel>
                  <div
                    className={`${
                      form.formState.errors.payment_date ? "border border-red-500 rounded-md" : ""
                    }`}
                  >
                    <FormDatePicker
                      name="payment_date"
                      placeholder={t('payment.placeholders.select_payment_date')}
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

            {/* Payment Mode */}
            <FormField
              control={form.control}
              name="payment_method"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="gap-1">
                    {t('payment.fields.payment_mode')} <span className="text-red-500">*</span>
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
                        <SelectValue placeholder={t('payment.placeholders.select_payment_mode')} />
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

            {/* Transaction ID */}
            <FormField
              control={form.control}
              name="transaction_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="gap-1">
                    {t('payment.fields.transaction_id')} <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('payment.placeholders.enter_transaction_id')}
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

            {/* Amount Paid */}
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="gap-1">
                    {t('payment.fields.amount_paid')} <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                        $
                      </span>
                      <Input
                        type="number"
                        placeholder={t('payment.placeholders.enter_amount_paid')}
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

            {/* Invoice Status */}
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="gap-1">
                    {t('payment.fields.invoice_status')} <span className="text-red-500">*</span>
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
                        <SelectValue placeholder={t('payment.placeholders.select_invoice_status')} />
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

            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('payment.fields.notes')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('payment.placeholders.enter_notes')}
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
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              form="paymentForm"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? t('common.submitting') : t('common.submit')}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

export default InvoiceAddPaymentModal