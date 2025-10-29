import React from "react"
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
import { FormDatePicker } from "../components/DatePicker"
import { useParams } from "@tanstack/react-router"

const billingSchema = z.object({
  client: z.string().nonempty("Client is required"),
  type: z.string().nonempty("Type is required"),
  frequency: z.string().nonempty("Frequency is required"),
  billing_type: z.string().nonempty("Billing Type is required"),
  billDate: z.date({ required_error: "Bill Date is required" }),
  dueDays: z
    .string()
    .nonempty("Payment Due Days is required")
    .refine((val) => Number(val) > 0, "Due Days must be greater than 0"),
  billingTypeCost: z
    .string()
    .nonempty("Billing Type Cost is required")
    .refine((val) => Number(val) > 0, "Cost must be greater than 0"),
  amount: z
    .string()
    .nonempty("Amount is required")
    .refine((val) => Number(val) > 0, "Amount must be greater than 0"),
  invoiceNotes: z.string().optional(),
})

type BillingFormValues = z.infer<typeof billingSchema>

interface AddBillingFormProps {
  id?: string
  type?: "add" | "edit"
}

const selectFields: {
  name: keyof Pick<
    BillingFormValues,
    "type" | "client" | "frequency" | "billing_type"
  >
  label: string
  placeholder: string
  options: { label: string; value: string }[]
}[] = [
  {
    name: "type",
    label: "Client Type",
    placeholder: "Select Type",
    options: [
      { label: "Company", value: "company" },
      { label: "Reseller", value: "reseller" },
    ],
  },
  {
    name: "client",
    label: "Client",
    placeholder: "Select Client",
    options: [
      { label: "Client A", value: "client_a" },
      { label: "Client B", value: "client_b" },
    ],
  },
  {
    name: "frequency",
    label: "Billing Frequency",
    placeholder: "Select Frequency",
    options: [
      { label: "Monthly", value: "monthly" },
      { label: "Yearly", value: "yearly" },
      { label: "Half-Yearly", value: "half_yearly" },
      { label: "Quarterly", value: "quarterly" },
    ],
  },
  {
    name: "billing_type",
    label: "Billing Type",
    placeholder: "Select Billing Type",
    options: [
      { label: "Fixed", value: "fixed" },
      { label: "Per Employee", value: "per_employee" },
    ],
  },
]

interface NumberField {
  name: keyof BillingFormValues
  label: string
  placeholder: string
  prefix?: string
}

const numberFields: NumberField[] = [
  {
    name: "billingTypeCost",
    label: "Billing Type Cost",
    placeholder: "Enter Cost",
    prefix: "$",
  },
  {
    name: "dueDays",
    label: "Payment Due Days",
    placeholder: "Enter Due Days",
  },
  {
    name: "amount",
    label: "Total Amount",
    placeholder: "Enter Amount",
    prefix: "$",
  },
]

const AddBillingForm: React.FC<AddBillingFormProps> = ({ id, type = "add" }) => {
  const form = useForm<BillingFormValues>({
    resolver: zodResolver(billingSchema),
    defaultValues: {
      client: "",
      type: "",
      frequency: "",
      billing_type: "",
      billDate: undefined,
      dueDays: "",
      billingTypeCost: "",
      amount: "",
      invoiceNotes: "",
    },
  })

  const { identifier } = useParams({ strict: false })

  const onSubmit = (data: BillingFormValues) => {
    console.log("Submitted Billing Data:", {
      ...data,
      billDate: data.billDate.toISOString().split("T")[0],
    })
  }

  return (
    <>
      <PageHeader showBackButton backTo={`/${identifier}/billing`}>
        <p className="text-lg font-semibold">
          {type === "edit" ? "Edit Billing" : "Add Billing"}
        </p>
      </PageHeader>

      <Main className="bg-white px-4 py-4">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid grid-cols-12 gap-6 rounded-xl bg-white py-4"
          >
            {selectFields.map(({ name, label, placeholder, options }) => (
              <div key={name} className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {label} <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value ?? ""}
                        >
                          <SelectTrigger
                            className={`w-full ${
                              form.formState.errors[name]
                                ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                                : ""
                            }`}
                          >
                            <SelectValue placeholder={placeholder} />
                          </SelectTrigger>
                          <SelectContent>
                            {options.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            ))}

            <div className="col-span-12 sm:col-span-4">
              <FormField
                control={form.control}
                name="billDate"
                render={() => (
                  <FormItem>
                    <FormLabel>
                      Bill Date <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormDatePicker
                      name="billDate"
                      placeholder="Select Bill Date"
                      control={form.control}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {numberFields.map(({ name, label, placeholder, prefix }) => (
              <div key={name} className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {label} <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          {prefix && (
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                              {prefix}
                            </span>
                          )}
                          <Input
                            type="number"
                            placeholder={placeholder}
                            className={`${prefix ? "pl-7" : ""} ${
                              form.formState.errors[name]
                                ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                                : ""
                            }`}
                            value={
                              typeof field.value === "object" &&
                              field.value instanceof Date
                                ? field.value.toISOString().split("T")[0]
                                : field.value ?? ""
                            }
                            onChange={(e) => field.onChange(e.target.value)}
                            onBlur={field.onBlur}
                            name={field.name}
                            ref={field.ref}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            ))}

            <div className="col-span-12">
              <FormField
                control={form.control}
                name="invoiceNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Invoice Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter any additional notes..."
                        rows={4}
                        className={`${
                          form.formState.errors.invoiceNotes
                            ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                            : ""
                        }`}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="col-span-12 mt-4 flex justify-end gap-3">
              <Button
                type="reset"
                variant="outline"
                onClick={() => form.reset()}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting
                  ? id
                    ? "Updating..."
                    : "Submitting..."
                  : id
                  ? "Update"
                  : "Submit"}
              </Button>
            </div>
          </form>
        </Form>
      </Main>
    </>
  )
}

export default AddBillingForm
