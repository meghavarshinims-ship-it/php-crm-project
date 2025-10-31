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
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/ui/page-header"
import { Main } from "@/components/layout/main"
import { useParams } from "@tanstack/react-router"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { useCreateReseller } from "../hooks/useReseller"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"

// ==========================
// Skeleton Loader
// ==========================
export function AddResellerSkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="space-y-6 p-6 grid grid-cols-12 gap-6">
        {[...Array(9)].map((_, i) => (
          <div key={i} className="col-span-12 sm:col-span-4">
            <Skeleton className="mb-2 h-5 w-40" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        ))}
        <div className="col-span-12 mt-4 flex justify-end">
          <Skeleton className="h-10 w-24 rounded-md" />
          <Skeleton className="ml-4 h-10 w-24 rounded-md" />
        </div>
      </CardContent>
    </Card>
  )
}

// ==========================
// Validation Schema
// ==========================
const resellerSchema = z
  .object({
    resellerName: z.string().nonempty("Reseller Name is required"),
    contactPerson: z.string().nonempty("Contact Person is required"),
    phone: z
      .string()
      .nonempty("Phone Number is required")
      .transform((val) => val.replace(/\D/g, ""))
      .refine((val) => val.length >= 10 && val.length <= 15, {
        message: "Phone number must be between 10 and 15 digits",
      }),
    email: z.string().nonempty("Email is required").email("Invalid email address"),
    logo: z
      .any()
      .refine((file) => file && file.length === 1, "Reseller logo is required")
      .refine(
        (file) =>
          file && ["image/png", "image/jpeg", "image/jpg"].includes(file[0]?.type),
        "Logo must be a PNG or JPG"
      ),
    password: z.string().min(6, "Password must be at least 6 characters long"),
    confirmPassword: z.string().nonempty("Confirm Password is required"),
    companies: z.array(z.string()).min(1, "Select at least one company"), // ✅ Add this
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })


type ResellerFormValues = z.infer<typeof resellerSchema>

// ==========================
// Add Reseller Form
// ==========================
const AddResellerForm: React.FC = () => {
  const form = useForm<ResellerFormValues>({
    resolver: zodResolver(resellerSchema),
    defaultValues: {
      resellerName: "",
      contactPerson: "",
      phone: "",
      email: "",
      password: "",
      confirmPassword: "",
      companies: [], 
    },
  })

  const [loading, setLoading] = useState(false)
  const { identifier } = useParams({ strict: false })
  const createResellerMutation = useCreateReseller()

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => setLoading(false), 500)
    return () => clearTimeout(timer)
  }, [])

  // ✅ Submit Handler
  const onSubmit = async (data: ResellerFormValues) => {
    try {
      const formData = new FormData()
      formData.append("name", data.resellerName)
      formData.append("contact_person", data.contactPerson)
      formData.append("phone_number", data.phone)
      formData.append("email", data.email)
      formData.append("reseller_logo", data.logo[0])
      formData.append("password", data.password)
      formData.append("password_confirmation", data.confirmPassword)
      formData.append("employee_id", "re003")


      await createResellerMutation.mutateAsync(formData)
      toast.success("Reseller created successfully!")
      form.reset()
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to create reseller.")
    }
  }

  return (
    <>
      <PageHeader showBackButton backTo={`/${identifier}/reseller`}>
        <p className="text-lg font-semibold">Add Reseller</p>
      </PageHeader>

      <Main className="bg-white px-4 py-6 rounded-xl">
        {loading ? (
          <AddResellerSkeleton />
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="grid grid-cols-12 gap-6"
            >
              {/* Company (Multi-Select) */}
{/* Company (Multi-Select with Checkboxes) */}
<div className="col-span-12 sm:col-span-4">
  <FormField
    control={form.control}
    name="companies"
    render={({ field }) => (
      <FormItem>
        <FormLabel>
          Companies <span className="text-red-500">*</span>
        </FormLabel>
        <FormControl>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                className="w-full justify-between max-h-[80px] overflow-y-auto py-0"
              >
                {field.value?.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {field.value.map((val: string) => (
                      <span
                        key={val}
                        className="px-2 py-0.5 bg-gray-100 text-sm rounded-md"
                      >
                        {val}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground">Select companies</span>
                )}
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-2">
              <div className="flex flex-col space-y-1">
                {["Company A", "Company B", "Company C" , "Company D" , "Company E", "Company F" ,"Company G" , "Company H"].map((company) => (
                  <label
                    key={company}
                    className="flex items-center space-x-2 rounded-md px-2 py-1 hover:bg-gray-100 cursor-pointer"
                  >
                    <Checkbox
                      checked={field.value?.includes(company)}
                      onCheckedChange={(checked) => {
                        const updated = checked
                          ? [...(field.value || []), company]
                          : field.value?.filter((v: string) => v !== company)
                        field.onChange(updated)
                      }}
                    />
                    <span className="text-sm">{company}</span>
                  </label>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />
</div>


              {/* Reseller Name */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="resellerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Reseller Name <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter reseller name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Contact Person */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="contactPerson"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Contact Person <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter contact person name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Phone Number */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Phone Number <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter phone number"
                          type="tel"
                          maxLength={20}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Email */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Email <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter email address" type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Reseller Logo */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="logo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Reseller Logo <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="file"
                          accept="image/png, image/jpeg"
                          onChange={(e) => field.onChange(e.target.files)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Password */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Password <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter password" type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Confirm Password */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Confirm Password <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Confirm password" type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Submit Buttons */}
              <div className="col-span-12 flex justify-end gap-3 mt-4">
                <Button
                  type="reset"
                  variant="outline"
                  onClick={() => form.reset()}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    form.formState.isSubmitting || createResellerMutation.isPending
                  }
                >
                  {createResellerMutation.isPending ? "Submitting..." : "Submit"}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </Main>
    </>
  )
}

export default AddResellerForm
