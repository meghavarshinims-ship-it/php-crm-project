import React, { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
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
import { PageHeader } from "@/components/ui/page-header"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { Main } from "@/components/layout/main"
import {
  getBillingFormData,
  BillingFormData,
  getBillById,
  getBillingOrganization,
} from "../api/billingApi"
import { useParams, useNavigate } from "@tanstack/react-router"
import { useCreateBill, useUpdateBill } from "../hooks/useBilling"
import { toast } from "@/lib/toast-utils"
import { Card, CardContent } from "@/components/ui/card"
import { useAuth } from "@/context/AuthContext"
import { AlertCircle } from "lucide-react"
import { useTranslation } from "react-i18next"


export function AddBillingSkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="grid grid-cols-12 gap-6 p-6">
        {[...Array(12)].map((_, i) => (
          <div key={i} className="col-span-12 sm:col-span-6 lg:col-span-4 2xl:col-span-3 flex flex-col gap-2">
            {/* Label Skeleton */}
            <div className="h-5 w-24 bg-gray-300 rounded animate-pulse"></div>
            {/* Input Skeleton */}
            <div className="h-10 w-full bg-gray-200 rounded-md animate-pulse"></div>
          </div>
        ))}

        {/* Buttons Skeleton */}
        <div className="col-span-12 mt-6 flex justify-end gap-4">
          <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
          <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
        </div>
      </CardContent>
    </Card>
  )
}

const preventLeadingSpace = (value?: string) => (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
  if ((value?.length ?? 0) === 0 && e.key === " ") {
    e.preventDefault();
  }
};

const AddBillingForm: React.FC = () => {
  const { t, i18n } = useTranslation()
  const { identifier, id } = useParams({ strict: false })
  const billingId = id && id !== "add" ? Number(id) : null
  const navigate = useNavigate()

  const { company } = useAuth()

  // ✅ Validation schema with translations
  const billingSchema = z.object({
    type: z.string().optional(),
    company_id: z.string().nonempty(t('reseller_billing.validation.company_required')),
    billing_frequency: z.string().nonempty(t('reseller_billing.validation.billing_frequency_required')),
    billing_type: z.string().nonempty(t('reseller_billing.validation.billing_type_required')),
    cost: z
      .string()
      .nonempty(t('reseller_billing.validation.cost_required'))
      .refine((val) => /^\d+(\.\d+)?$/.test(val), {
        message: t('reseller_billing.validation.cost_valid_number'),
      })
      .refine((val) => Number(val) > 0, {
        message: t('reseller_billing.validation.cost_greater_than_zero'),
      }),
    billing_month: z.string().optional(),
    billing_date: z.string().nonempty(t('reseller_billing.validation.billing_day_required')),
    billing_due_days: z
      .string()
      .nonempty(t('reseller_billing.validation.billing_due_days_required'))
      .refine((val) => /^\d+$/.test(val), {
        message: t('reseller_billing.validation.billing_due_days_valid_number'),
      })
      .refine((val) => Number(val) > 0, {
        message: t('reseller_billing.validation.billing_due_days_greater_than_zero'),
      })
      .refine((val) => Number(val) <= 365, {
        message: t('reseller_billing.validation.due_days_max_365'),
      }),
    tax_percentage: z
      .string()
      .nonempty(t('reseller_billing.validation.tax_percentage_required'))
      .refine((val) => /^\d+(\.\d+)?$/.test(val), {
        message: t('reseller_billing.validation.tax_percentage_valid_number'),
      })
      .refine((val) => Number(val) <= 100, {
        message: t('reseller_billing.validation.tax_percentage_max_100'),
      }),
    invoice_notes: z.string().optional(),
    total: z.string().optional(),
  }).refine(
    (data) => {
      if (data.billing_frequency === "monthly") return true;
      return !!data.billing_month;
    },
    {
      message: t('reseller_billing.validation.billing_month_required'),
      path: ["billing_month"],
    }
  )

  type BillingFormValues = z.infer<typeof billingSchema>

  const [formData, setFormData] = useState<BillingFormData>({
    billing_frequency_options: [],
    billing_type_options: [],
    months: [],
    month_dates: {},

  })
  const [costText, setCostText] = useState('')
  const [employeeCount, setEmployeeCount] = useState(0)



  const form = useForm<BillingFormValues>({
    resolver: zodResolver(billingSchema),
    defaultValues: {
      type: "companies",
      company_id: "",
      billing_frequency: "",
      billing_type: "",
      cost: "",
      billing_month: "",
      billing_date: "",
      billing_due_days: "",
      tax_percentage: "",
      invoice_notes: "",
      total: '0'
    },
  })
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);
  const [loadingBilling, setLoadingBilling] = useState(false);
  const { mutateAsync: createBill, isPending: creating } = useCreateBill();
  const { mutateAsync: updateBill, isPending: updating } = useUpdateBill();

  useEffect(() => {
    const fetchFormAndBilling = async () => {
      setLoadingDropdowns(true);
      setLoadingBilling(true);
      try {
        const resellerId = company?.reseller_id ?? 0;
        const formRes = await getBillingFormData(resellerId, i18n.language);
        setFormData(formRes);
        if (billingId) {
          const billingData = await getBillById(billingId, i18n.language);
          const companyId = String(billingData.company_id ?? "");
          form.reset({
            company_id: companyId,
            billing_frequency: billingData.billing_frequency ?? "",
            billing_type: billingData.billing_type ?? "",
            cost: String(billingData.cost ?? ""),
            billing_month: String(billingData.billing_month ?? ""),
            billing_date: String(billingData.billing_date ?? ""),
            billing_due_days: String(billingData.billing_due_days ?? ""),
            tax_percentage: String(billingData.tax_percentage ?? ""),
            invoice_notes: billingData.invoice_notes ?? "",
            total: billingData.total !== undefined ? Number(billingData.total).toFixed(2) : "0.00",
          });
        }
      } catch (error) {
        toast.error(t('reseller_billing.messages.failed_to_load'), { duration: 3000 });
        console.error(error);
      } finally {
        setLoadingDropdowns(false);
        setLoadingBilling(false);
      }
    };
    fetchFormAndBilling();
  }, [billingId, company?.reseller_id, t, i18n.language]);

  const onSubmit = async (data: BillingFormValues) => {
    const payload = {
      billing_users: data.type,
      company_id: Number(data.company_id),
      company: "N/A",
      billing_frequency: data.billing_frequency,
      billing_type: data.billing_type,
      cost: Number(data.cost),
      billing_month: data.billing_frequency === "monthly" ? null : Number(data.billing_month),
      billing_date: Number(data.billing_date),
      billing_due_days: Number(data.billing_due_days),
      tax_percentage: Number(data.tax_percentage),
      invoice_notes: data.invoice_notes || "N/A",
      total: Number(data.total)
    }

    try {
      if (billingId) {
        await updateBill({ id: billingId, bill: payload })
        toast.success(t('reseller_billing.messages.updated_successfully'), { duration: 3000 })
      } else {
        await createBill(payload as any)
        toast.success(t('reseller_billing.messages.created_successfully'), { duration: 3000 })
      }
      navigate({ to: `/${identifier}/billing` })
    } catch (error: any) {
      const backendErrors =
        error?.response?.data?.errors ||
        error?.response?.data?.message ||
        t('reseller_billing.messages.failed_to_save')

      if (typeof backendErrors === "object") {
        const messages = Object.values(backendErrors).flatMap((errMsg: any) =>
          Array.isArray(errMsg) ? errMsg : [String(errMsg)]
        )

        messages.forEach((msg, index) => {
          setTimeout(() => {
            const id = toast.error(msg, { duration: 3000 })
            setTimeout(() => toast.dismiss(id), 3000)
          }, index * 2000)
        })
      } else {
        const id = toast.error(String(backendErrors), { duration: 3000 })
        setTimeout(() => toast.dismiss(id), 3000)
      }
    }
  }
  const selectedMonth = form.watch("billing_month");
  const billingDateOptions = React.useMemo(() => {
    const monthNumber = Number(selectedMonth);
    if (!selectedMonth) {
      return Array.from({ length: 31 }, (_, i) => i + 1);
    }
    const totalDays = formData.month_dates[monthNumber];
    return Array.from({ length: totalDays }, (_, i) => i + 1);
  }, [selectedMonth, formData.month_dates]);


  const watchBillingFrequency = form.watch("billing_frequency")
  // const watchType = form.watch("type")
  const watchBillingType = form.watch("billing_type")
  const watchCost = form.watch("cost")
  const watchTax = form.watch("tax_percentage")
  const watchCompanyId = form.watch("company_id")

  const toTitleCase = (str: string) =>
    str
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());

  useEffect(() => {
    if (watchBillingFrequency && watchBillingType) {
      if (watchBillingType === 'employee') {
        setCostText(t('reseller_billing.cost_per', { frequency: watchBillingFrequency }))
      } else {
        setCostText(`${toTitleCase(watchBillingType)} - ${t('reseller_billing.cost_per', { frequency: watchBillingFrequency })}`)
      }
    }
  }, [watchBillingFrequency, watchBillingType, t])

  useEffect(() => {
    const cost = Number(watchCost) || 0
    const tax = Number(watchTax) || 0
    const companyId = Number(watchCompanyId)

    const selectedCompany = clients?.find(
      (c: any) => Number(c.id) === companyId
    )
    const employeeCount = selectedCompany?.number_of_count || 0
    setEmployeeCount(employeeCount)

    if (!watchBillingType || !cost) {
      form.setValue("total", "")
      return
    }

    if (watchBillingType === "employee") {
      const subtotal = cost * employeeCount
      const total = subtotal + (subtotal * tax) / 100
      form.setValue("total", total.toFixed(2))
    } else {
      const total = cost + (cost * tax) / 100
      form.setValue("total", total.toFixed(2))
    }
  }, [watchBillingType, watchCost, watchTax, watchCompanyId, formData])

  const type = form.watch('type') || 'companies';
  const [clients, setClients] = useState<{ id: number; name: string; number_of_count: number }[]>([]);

  useEffect(() => {
    const fetchAndSetClients = async () => {
      try {
        const orgData = await getBillingOrganization(type, i18n.language);
        setFormData(prev => ({
          ...prev,
          ...orgData,
        }));
        setClients(orgData.data);
        form.setValue('company_id', '');
      } catch (err) {
        console.error("Failed to fetch organizations", err);
      }
    };

    fetchAndSetClients();
  }, [type, i18n.language]);

  return (
    <>
      <PageHeader className="border-b" showBackButton backTo={`/${identifier}/billing`}>
        <p className="text-lg font-semibold">
          {billingId ? t('reseller_billing.edit_billing') : t('reseller_billing.add_billing')}
        </p>
      </PageHeader>

      <Main className="bg-white px-4 py-6">
        {loadingDropdowns || loadingBilling ? (
          <AddBillingSkeleton />
        ) : (
          <>
            <div className='pr-4 pb-1 block sm:hidden'>
              <h1 className="text-lg md:text-lg lg:text-xl font-bold ">
                {billingId ? t('reseller_billing.edit_billing') : t('reseller_billing.add_billing')}
              </h1>
            </div>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="grid grid-cols-12 gap-6 rounded-xl bg-white py-4"
              >
                {/* Type Dropdown */}
                <div className="col-span-12 sm:col-span-6 lg:col-span-4">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field, formState }) => {
                      const fieldError = formState.errors[field.name]
                      return (
                        <FormItem>
                          <FormLabel className="gap-1">
                            {t('reseller_billing.fields.type')} <span className="text-red-500">*</span>
                          </FormLabel>
                          <FormControl>
                            <Select value={field.value || "companies"} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                <SelectValue placeholder={t('reseller_billing.placeholders.select_type')} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="companies">{t('reseller_billing.options.company')}</SelectItem>
                                <SelectItem value="resellers">{t('reseller_billing.options.reseller')}</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          {fieldError && (
                            <div className="flex items-center gap-1 text-red-500">
                              <AlertCircle className="h-4 w-4 flex-shrink-0" />
                              <FormMessage className="text-xs" />
                            </div>
                          )}
                        </FormItem>
                      )
                    }}
                  />
                </div>

                {/* Client / Company Dropdown */}
                <div className="col-span-12 sm:col-span-6 lg:col-span-4">
                  <FormField
                    control={form.control}
                    name="company_id"
                    render={({ field, formState }) => {
                      const [searchTerm, setSearchTerm] = React.useState("");

                      const filteredClients = React.useMemo(() => {
                        if (!searchTerm) return clients;
                        return clients.filter((c) =>
                          c.name.toLowerCase().includes(searchTerm.toLowerCase())
                        );
                      }, [searchTerm, clients]);
                      const fieldError = formState.errors[field.name];
                      return (
                        <FormItem>
                          <FormLabel className="gap-1">
                            {t('reseller_billing.fields.company')} <span className="text-red-500">*</span>
                          </FormLabel>
                          <FormControl>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                <SelectValue placeholder={t('reseller_billing.placeholders.select_company')} />
                              </SelectTrigger>

                              <SelectContent className="max-h-80 overflow-y-auto">
                                {/* Sticky search input */}
                                {clients.length > 0 && (
                                  <div className="sticky top-[-5px] z-10 bg-white px-2 pt-1 pb-2 border-b">
                                    <input
                                      type="text"
                                      placeholder={t('common.search')}
                                      className="w-full px-2 py-1 border rounded"
                                      value={searchTerm}
                                      onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                  </div>
                                )}

                                {/* Render filtered companies */}
                                {filteredClients.length > 0
                                  ? filteredClients.map((c) => (
                                    <SelectItem key={c.id} value={String(c.id)}>
                                      {c.name}
                                    </SelectItem>
                                  ))
                                  : (
                                    <SelectItem value="na" disabled>
                                      {t('reseller_billing.no_company_available')}
                                    </SelectItem>
                                  )}
                              </SelectContent>
                            </Select>
                          </FormControl>
                          {fieldError && (
                            <div className="flex items-center gap-1 text-red-500">
                              <AlertCircle className="h-4 w-4 flex-shrink-0" />
                              <FormMessage className="text-xs" />
                            </div>
                          )}
                        </FormItem>
                      );
                    }}
                  />
                </div>

                {/* Dynamic Selects */}
                {[
                  {
                    name: "billing_frequency",
                    label: t('reseller_billing.fields.billing_frequency'),
                    placeholder: t('reseller_billing.placeholders.select_billing_frequency'),
                    options: formData.billing_frequency_options,
                  },
                  {
                    name: "billing_type",
                    label: t('reseller_billing.fields.billing_type'),
                    placeholder: t('reseller_billing.placeholders.select_billing_type'),
                    options: formData.billing_type_options,
                  },
                  {
                    name: "billing_month",
                    label: t('reseller_billing.fields.billing_month'),
                    placeholder: t('reseller_billing.placeholders.select_billing_month'),
                    options: formData.months,
                  },
                ].map(({ name, label, placeholder, options }) => {
                  if (name === "billing_month" && watchBillingFrequency === "monthly") {
                    return null;
                  }
                  return (
                    <div key={name} className="col-span-12 sm:col-span-6 lg:col-span-4">
                      <FormField
                        control={form.control}
                        name={name as keyof BillingFormValues}
                        render={({ field, formState }) => {
                          const fieldError = formState.errors[field.name]
                          return (
                            <FormItem>
                              <FormLabel className="gap-1">
                                {label} <span className="text-red-500">*</span>
                              </FormLabel>
                              <FormControl>
                                <Select value={field.value ?? ''} onValueChange={field.onChange}>
                                  <SelectTrigger className="w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                    <SelectValue placeholder={placeholder} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <div className="max-h-64 overflow-y-auto">
                                      {options.map((opt) => {
                                        let displayLabel = opt.label;
                                        if (name === "billing_type" && opt.value === "employee") {
                                          displayLabel = t('reseller_billing.options.per_employee');
                                        }
                                        return (
                                          <SelectItem key={opt.value} value={String(opt.value)}>
                                            {displayLabel}
                                          </SelectItem>
                                        );
                                      })}
                                    </div>
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              {fieldError && (
                                <div className="flex items-center gap-1 text-red-500">
                                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                  <FormMessage className="text-xs" />
                                </div>
                              )}
                            </FormItem>
                          )
                        }}
                      />
                    </div>
                  )
                })}

                {/* Billing Date Dropdown */}
                <div className="col-span-12 sm:col-span-6 lg:col-span-4">
                  <FormField
                    control={form.control}
                    name="billing_date"
                    render={({ field, formState }) => {
                      const fieldError = formState.errors[field.name]
                      return (
                        <FormItem>
                          <FormLabel className="gap-1">
                            {t('reseller_billing.fields.billing_generation_date')} <span className="text-red-500">*</span>
                          </FormLabel>
                          <FormControl>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                <SelectValue placeholder={t('reseller_billing.placeholders.select_day')} />
                              </SelectTrigger>
                              <SelectContent>
                                <div className="max-h-64 overflow-y-auto">
                                  {billingDateOptions.map((day) => (
                                    <SelectItem key={day} value={String(day)}>
                                      {day}
                                    </SelectItem>
                                  ))}
                                </div>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          {fieldError && (
                            <div className="flex items-center gap-1 text-red-500">
                              <AlertCircle className="h-4 w-4 flex-shrink-0" />
                              <FormMessage className="text-xs" />
                            </div>
                          )}
                        </FormItem>
                      )
                    }}
                  />
                </div>

                {/* Cost */}
                <div className="col-span-12 sm:col-span-6 lg:col-span-4">
                  <FormField
                    control={form.control}
                    name="cost"
                    render={({ field, formState }) => {
                      const fieldError = formState.errors[field.name]
                      return (
                        <FormItem>
                          <div className="flex justify-between items-center">
                            <FormLabel className="gap-1">
                              {costText ? costText : t('reseller_billing.fields.cost')} <span className="text-red-500">*</span>
                            </FormLabel>
                          </div>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder={t('reseller_billing.placeholders.enter_cost')}
                              {...field}
                            />
                          </FormControl>
                          {/* ✅ Show employee count only if billing type is employee */}
                          {watchBillingType === "employee" && (
                            <span className="text-sm font-medium text-gray-600">
                              {t('reseller_billing.total_employees')}: {employeeCount}
                            </span>
                          )}
                          {fieldError && (
                            <div className="flex items-center gap-1 text-red-500">
                              <AlertCircle className="h-4 w-4 flex-shrink-0" />
                              <FormMessage className="text-xs" />
                            </div>
                          )}
                        </FormItem>
                      )
                    }}
                  />
                </div>

                {/* Due Days & Tax */}
                {[
                  {
                    name: "billing_due_days",
                    label: t('reseller_billing.fields.due_days'),
                    placeholder: t('reseller_billing.placeholders.enter_due_days')
                  },
                  {
                    name: "tax_percentage",
                    label: t('reseller_billing.fields.tax_percentage'),
                    placeholder: t('reseller_billing.placeholders.enter_tax_percentage')
                  },
                ].map(({ name, label, placeholder }) => (
                  <div key={name} className="col-span-12 sm:col-span-6 lg:col-span-4">
                    <FormField
                      control={form.control}
                      name={name as keyof BillingFormValues}
                      render={({ field, formState }) => {
                        const fieldError = formState.errors[field.name]
                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {label} <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder={placeholder}
                                {...field}
                                onKeyDown={preventLeadingSpace(field.value ?? '')}
                              />
                            </FormControl>
                            {fieldError && (
                              <div className="flex items-center gap-1 text-red-500">
                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                <FormMessage className="text-xs" />
                              </div>
                            )}
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                ))}

                {/* Total Cost */}
                <div className="col-span-12 sm:col-span-6 lg:col-span-4">
                  <FormField
                    control={form.control}
                    name="total"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('reseller_billing.fields.total_cost')}
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            disabled
                            placeholder=""
                            className="disabled:text-black disabled:bg-gray-100"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Notes */}
                <div className="col-span-12">
                  <FormField
                    control={form.control}
                    name="invoice_notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('reseller_billing.fields.invoice_notes')}</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t('reseller_billing.placeholders.enter_invoice_notes')}
                            rows={3}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-red-500" />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Buttons */}
                <div className="col-span-12 mt-4 flex justify-end gap-3">
                  <Button
                    type="reset"
                    variant="outline"
                    onClick={() => navigate({ to: `/${identifier}/billing` })}
                  >
                    {t('common.cancel')}
                  </Button>
                  <Button type="submit" disabled={creating || updating}>
                    {creating
                      ? t('common.submitting')
                      : updating
                        ? t('common.updating')
                        : billingId
                          ? t('common.update')
                          : t('common.submit')}
                  </Button>
                </div>
              </form>
            </Form>
          </>
        )}
      </Main>
    </>
  )
}

export default AddBillingForm
