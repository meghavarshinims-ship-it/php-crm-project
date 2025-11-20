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
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent } from "@/components/ui/card"
import { useAuth } from "@/context/AuthContext"
import { AlertCircle } from "lucide-react"


export function AddBillingSkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="space-y-6 p-6 grid grid-cols-12 gap-6">
        {/* Company */}
        <div className="col-span-12 sm:col-span-4">
          <Skeleton className="mb-2 h-5 w-40" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>

        {/* Billing Frequency */}
        <div className="col-span-12 sm:col-span-4">
          <Skeleton className="mb-2 h-5 w-40" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>

        {/* Billing Type */}
        <div className="col-span-12 sm:col-span-4">
          <Skeleton className="mb-2 h-5 w-40" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>

        {/* Billing Month */}
        <div className="col-span-12 sm:col-span-4">
          <Skeleton className="mb-2 h-5 w-40" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>

        {/* Billing Date */}
        <div className="col-span-12 sm:col-span-4">
          <Skeleton className="mb-2 h-5 w-40" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>

        {/* Cost */}
        <div className="col-span-12 sm:col-span-4">
          <Skeleton className="mb-2 h-5 w-40" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>

        {/* Due Days */}
        <div className="col-span-12 sm:col-span-4">
          <Skeleton className="mb-2 h-5 w-40" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>

        {/* Tax Percentage */}
        <div className="col-span-12 sm:col-span-4">
          <Skeleton className="mb-2 h-5 w-40" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>

        {/* Notes */}
        <div className="col-span-12">
          <Skeleton className="mb-2 h-5 w-40" />
          <Skeleton className="h-24 w-full rounded-md" />
        </div>

        {/* Buttons */}
        <div className="col-span-12 mt-4 flex justify-end">
          <Skeleton className="h-10 w-24 rounded-md" />
          <Skeleton className="ml-4 h-10 w-24 rounded-md" />
        </div>
      </CardContent>
    </Card>
  )
}
// ✅ Validation schema
const billingSchema = z.object({
  type: z.string().optional(),
  company_id: z.string().nonempty("Company is required"),
  billing_frequency: z.string().nonempty("Billing frequency is required"),
  billing_type: z.string().nonempty("Billing type is required"),
  cost: z
  .string()
  .nonempty("Cost is required")
  .refine((val) => /^\d+(\.\d+)?$/.test(val), {
    message: "Cost must be a valid number",
  })
  .refine((val) => Number(val) > 0, {
    message: "Cost must be greater than 0",
  }),
  billing_month: z.string().nonempty("Billing month is required"),
  billing_date: z.string().nonempty("Billing day is required"),
  billing_due_days: z
  .string()
  .nonempty("Billing due days are required")
  .refine((val) => /^\d+$/.test(val), {
    message: "Billing due days must be a valid number",
  })
  .refine((val) => Number(val) > 0, {
    message: "Billing due days must be greater than 0",
  })
  .refine((val) => Number(val) <= 365, {
    message: "Due days cannot exceed 365",
  }),
  tax_percentage: z
  .string()
  .nonempty("Tax percentage is required")
  .refine((val) => /^\d+(\.\d+)?$/.test(val), {
    message: "Tax percentage must be a valid number",
  })
  .refine((val) => Number(val) <= 100, {
    message: "Tax percentage cannot exceed 100%",
  }),
  invoice_notes: z.string().optional(),
  total: z.string().optional(),
})

type BillingFormValues = z.infer<typeof billingSchema>
export const preventLeadingSpace = (value?: string) => (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
  if ((value?.length ?? 0) === 0 && e.key === " ") {
    e.preventDefault();
  }
};

const AddBillingForm: React.FC = () => {
  const { identifier, id } = useParams({ strict: false })
  const billingId = id && id !== "add" ? Number(id) : null
  const navigate = useNavigate()

  const { company } = useAuth()



  const [formData, setFormData] = useState<BillingFormData>({
    billing_frequency_options: [],
    billing_type_options: [],
    months: [],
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
      total:'0'
    },
  })
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);
  const [loadingBilling, setLoadingBilling] = useState(false);
  const { mutateAsync: createBill, isPending: creating } = useCreateBill();
  const { mutateAsync: updateBill, isPending: updating } = useUpdateBill();

  const loading = loadingDropdowns || loadingBilling || creating || updating;
  useEffect(() => {
    const fetchData = async () => {
       setLoadingDropdowns(true)
      try {
      const resellerId = company?.reseller_id ?? 0;
       const res = await getBillingFormData(resellerId);
        setFormData(res)
      }  catch {
        toast.error("Failed to load form data", { duration: 3000 })
      } finally {
        setLoadingDropdowns(false)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    const fetchBilling = async () => {
      if (!billingId) return
      setLoadingBilling(true)
      try {
        const billingData = await getBillById(billingId)
        form.reset({
          company_id: String(billingData.company_id ?? ""),
          billing_frequency: billingData.billing_frequency ?? "",
          billing_type: billingData.billing_type ?? "",
          cost: String(billingData.cost ?? ""),
          billing_month: String(billingData.billing_month ?? ""),
          billing_date: String(billingData.billing_date ?? ""),
          billing_due_days: String(billingData.billing_due_days ?? ""),
          tax_percentage: String(billingData.tax_percentage ?? ""),
          invoice_notes: billingData.invoice_notes ?? "",
        })
      } catch {
        toast.error("Failed to load form data", { duration: 3000 })
      } finally {
        setLoadingBilling(false)
      }
    }
    fetchBilling()
  }, [billingId])

  const onSubmit = async (data: BillingFormValues) => {
    const payload = {
      billing_users: data.type,
      company_id: Number(data.company_id),
      company: "N/A",
      billing_frequency: data.billing_frequency,
      billing_type: data.billing_type,
      cost: Number(data.cost),
      billing_month: Number(data.billing_month),
      billing_date: Number(data.billing_date),
      billing_due_days: Number(data.billing_due_days),
      tax_percentage: Number(data.tax_percentage),
      invoice_notes: data.invoice_notes || "N/A",
      total:Number(data.total)
    }

    try {
      if (billingId) {
        await updateBill({ id: billingId, bill: payload })
        toast.success("Billing updated successfully", {duration: 3000})
      } else {
        await createBill(payload as any)
        toast.success("Billing created successfully", {duration: 3000})
      }
      navigate({ to: `/${identifier}/billing` })
    } catch (error: any) {
      const backendErrors =
        error?.response?.data?.errors ||
        error?.response?.data?.message ||
        "Failed to save billing. Please try again."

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

  const billingDateOptions = Array.from({ length: 30 }, (_, i) => i + 1)
  const watchBillingFrequency = form.watch("billing_frequency")
  const watchType = form.watch("type")
  const watchBillingType = form.watch("billing_type")
  const watchCost = form.watch("cost")
  const watchTax = form.watch("tax_percentage")
  const watchCompanyId = form.watch("company_id")

  const toTitleCase = (str:string) =>
    str
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());

  useEffect(() => {
      if(watchBillingFrequency && watchBillingType){
        if(watchBillingType ==='employee'){
            setCostText(`Cost per ${watchBillingFrequency} `)
        } else {
          setCostText(`${toTitleCase(watchBillingType)} - Cost per ${watchBillingFrequency}`)
        }
      }

  }, [watchBillingFrequency,watchBillingType])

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
      const orgData = await getBillingOrganization(type) ;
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
}, [type]);

  return (
    <>
      <PageHeader showBackButton backTo={`/${identifier}/billing`}>
        <p className="text-lg font-semibold">
          {billingId ? "Edit Billing" : "Add Billing"}
        </p>
      </PageHeader>
      
          <Main className="bg-white px-4 py-6">
            {loading ? (
                <AddBillingSkeleton />
              ) : (
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="grid grid-cols-12 gap-6 rounded-xl bg-white py-4"
                >
                    {/* Type Dropdown */}
                    <div className="col-span-12 sm:col-span-4">
                      <FormField
                      control={form.control}
                      name="type"
                      render={({ field,formState }) => {
                        const fieldError = formState.errors[field.name]
                        return (
                        <FormItem>
                          <FormLabel className="gap-1">Type <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Select value={field.value || "companies"} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select Type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="companies">Company</SelectItem>
                                <SelectItem value="resellers">Reseller</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          {fieldError && (
                            <div className="flex items-center gap-1 text-red-500">
                              <AlertCircle className="h-4 w-4 flex-shrink-0" />
                              <FormMessage className="text-xs"/>
                            </div>
                          )}
                        </FormItem>
                      )}}
                    />
                    </div>

                    {/* Client / Company Dropdown */}
                    <div className="col-span-12 sm:col-span-4">
                    <FormField
                      control={form.control}
                      name="company_id"
                      render={({ field , formState}) => {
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
                              Company <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <Select value={field.value} onValueChange={field.onChange}>
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder="Select Company" />
                                </SelectTrigger>

                                <SelectContent className="max-h-80 overflow-y-auto">
                                  {/* Sticky search input */}
                                  {clients.length > 0 && (
                                    <div className="sticky top-[-5px] z-10 bg-white px-2 pt-1 pb-2 border-b">
                                      <input
                                        type="text"
                                        placeholder="Search..."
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
                                        <SelectItem value="na" disabled>No Company available</SelectItem>
                                      )}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            {fieldError && (
                              <div className="flex items-center gap-1 text-red-500">
                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                <FormMessage className="text-xs"/>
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
                      label: "Billing Frequency",
                      options: formData.billing_frequency_options,
                    },
                    {
                      name: "billing_type",
                      label: "Billing Type",
                      options: formData.billing_type_options,
                    },
                    {
                      name: "billing_month",
                      label: "Billing Month",
                      options: formData.months,
                    },
                  ].map(({ name, label, options }) => (
                    <div key={name} className="col-span-12 sm:col-span-4">
                      <FormField
                        control={form.control}
                        name={name as keyof BillingFormValues}
                        render={({ field , formState }) => {
                          const fieldError = formState.errors[field.name]
                          return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {label} <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <Select value={field.value} onValueChange={field.onChange}>
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder={`Select ${label}`} />
                                </SelectTrigger>
                                <SelectContent>
                                  {options.map((opt) => {
                                    let displayLabel = opt.label;
                                    if (name === "billing_type" && opt.value === "employee") {
                                      displayLabel =
                                      watchType === "companies" ? "Per Employee" : "Per Employee";
                                    }
                                    return (
                                      <SelectItem key={opt.value} value={String(opt.value)}>
                                        {displayLabel}
                                      </SelectItem>
                                    );
                                  })}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            {fieldError && (
                              <div className="flex items-center gap-1 text-red-500">
                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                <FormMessage className="text-xs"/>
                              </div>
                            )}
                          </FormItem>
                        )}}
                      />
                    </div>
                  ))}

                  

                  {/* Billing Date Dropdown */}
                  <div className="col-span-12 sm:col-span-4">
                    <FormField
                      control={form.control}
                      name="billing_date"
                      render={({ field , formState }) => {
                        const fieldError = formState.errors[field.name]
                        return (
                        <FormItem>
                          <FormLabel className="gap-1">
                            Billing Days <span className="text-red-500">*</span>
                          </FormLabel>
                          <FormControl>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select Day" />
                              </SelectTrigger>
                              <SelectContent>
                                {billingDateOptions.map((day) => (
                                  <SelectItem key={day} value={String(day)}>
                                    {day}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormControl>
                           {fieldError && (
                              <div className="flex items-center gap-1 text-red-500">
                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                <FormMessage className="text-xs"/>
                              </div>
                            )}
                        </FormItem>
                      )}}
                    />
                  </div>
                  {/* Cost */}
                  <div className="col-span-12 sm:col-span-4">
                    <FormField
                      control={form.control}
                      name="cost"
                      render={({ field , formState }) => {
                        const fieldError = formState.errors[field.name]
                        return (
                        <FormItem>
                        <div className="flex justify-between items-center">
                            <FormLabel className="gap-1">
                              {costText ? costText : "Cost ($)"} <span className="text-red-500">*</span>
                            </FormLabel>
                          </div>
                          <FormControl>
                            <Input type="number" placeholder="Enter Cost" {...field} />
                          </FormControl>
                           {/* ✅ Show employee count only if billing type is employee */}
                            {watchBillingType === "employee" && (
                              <span className="text-sm font-medium text-gray-600">
                                Total {watchType ==='companies' ? "Employees": "Employees" } : {employeeCount}
                              </span>
                            )}
                           {fieldError && (
                              <div className="flex items-center gap-1 text-red-500">
                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                <FormMessage className="text-xs"/>
                              </div>
                            )}
                        </FormItem>
                      )}}
                    />
                  </div>
                  {/* Due Days & Tax */}
                  {[
                    { name: "billing_due_days", label: "Due Days (max 365)" },
                    { name: "tax_percentage", label: "Tax Percentage (%)" },
                  ].map(({ name, label }) => (
                    <div key={name} className="col-span-12 sm:col-span-4">
                      <FormField
                        control={form.control}
                        name={name as keyof BillingFormValues}
                        render={({ field , formState }) => {
                          const fieldError = formState.errors[field.name]
                          return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {label} <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder={`Enter ${label}`}
                                {...field}
                                onKeyDown={preventLeadingSpace(field.value)}
                              />
                            </FormControl>
                             {fieldError && (
                              <div className="flex items-center gap-1 text-red-500">
                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                <FormMessage className="text-xs"/>
                              </div>
                            )}
                          </FormItem>
                        )}}
                      />
                    </div>
                  ))}

              <div className="col-span-12 sm:col-span-4">
                    <FormField
                      control={form.control}
                      name="total"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Total Cost ($)
                          </FormLabel>
                          <FormControl>
                            <Input type="number" disabled placeholder="" className="disabled:text-black disabled:bg-gray-100" {...field} />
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
                          <FormLabel>Invoice Notes</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Enter Your Invoice Notes..." rows={3} {...field} />
                          </FormControl>
                          <FormMessage className="text-red-500" />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Buttons */}
                  <div className="col-span-12 mt-4 flex justify-end gap-3">
                    <Button type="reset" variant="outline" onClick={() => navigate({ to: `/${identifier}/billing` })}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={creating || updating}>
                      {creating
                        ? "Submitting..."
                        : updating
                        ? "Updating..."
                        : billingId
                        ? "Update"
                        : "Submit"}
                    </Button>
                  </div>
                </form>
              </Form>
            )}
          </Main>
        
    </>
  )
}

export default AddBillingForm
