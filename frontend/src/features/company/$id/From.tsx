import React, { useEffect, useState } from "react"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useNavigate, useParams } from "@tanstack/react-router"
import { Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { PageHeader } from "@/components/ui/page-header"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Main } from "@/components/layout/main"
import { useCreateCompany, useCompany, useUpdateCompany, useResellers } from "../hooks/useCompany"
import { PhoneInputField } from "@/features/contacts/ClientDetail/ClientDetailform"
import { useAuth } from "@/context/AuthContext"
import { CompanyCreatePayload } from "../api/companyApi"

// ==========================
// Skeleton Loader
// ==========================
export function AddCompanySkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="grid grid-cols-12 gap-6 p-6">
        {[...Array(8)].map((_, i) => (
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
const companySchema = z
  .object({
    name: z.string().nonempty("Company name is required"),
    email: z.string().email("Invalid email address"),
    phone: z
      .string()
      .nonempty("Phone Number is required")
      .transform((val) => val.replace(/\D/g, ""))
      .refine((val) => val.length >= 7 && val.length <= 15, {
        message: "Phone number must be between 7 and 15 digits",
      }),
    phone_number_country_code: z.string().nonempty("Country code is required"),
    address: z.string().nonempty("Company address is required"),
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
    reseller: z.string().optional(),
    reseller_id: z.number().optional(),
    crm_type: z.string().optional(),
    contact_person: z.string().optional(),
    status: z.string().optional(),
    timezone_id: z.number().optional(),
  })
  .refine(
    (data) =>
      !data.password ||
      !data.confirmPassword ||
      data.password === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  )

type CompanyFormValues = z.infer<typeof companySchema>

// ==========================
// Add / Edit Company Form
// ==========================
const AddEditCompanyForm: React.FC = () => {

  
  const { id, identifier } = useParams({ strict: false }) as {
    id?: string
    identifier: string
  }
  const isEditMode = id && id !== "add" ? Number(id) : null
  const navigate = useNavigate()
  
  const { company } = useAuth()
  const { data: existingCompany, isLoading: loadingCompany } = useCompany(
    Number(id)
  )
  const createCompanyMutation = useCreateCompany()
  const updateCompanyMutation = useUpdateCompany()

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      password: "",
      confirmPassword: "",
      reseller: "",
      contact_person: ""
    },
  })

  const [loading, setLoading] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  useEffect(() => {
  // Start loading while data is being fetched
  setLoading(true)

  if (existingCompany && isEditMode) {
   
    form.reset({
      name: existingCompany.name || "",
      email: existingCompany.email || "",
      phone: existingCompany.phone || "",
      address: existingCompany.address || "",
      reseller_id: existingCompany.reseller_id || undefined,
      crm_type: existingCompany.crm_type || "default",
      contact_person: existingCompany.contact_person || "",
      status: existingCompany.status || "active",
      timezone_id: existingCompany.timezone_id || 1,
    })
  }

  // Stop loading when form has been reset
  setLoading(false)
}, [existingCompany, isEditMode, form])



  // ✅ Handle submit (Add or Edit)
 const onSubmit = async (data: CompanyFormValues) => {
    try {
      const payload: CompanyCreatePayload = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        address: data.address,
        identifier: data.name.toLowerCase().replace(/\s+/g, ""), // ✅ generate identifier
        crm_type: "default",
        contact_person: data.name,
        status: "active",
        timezone_id: 1,
        reseller_id: data.reseller ? Number(data.reseller) : company?.reseller_id,
        password: data.password,
      }

      if (isEditMode && id) {
        // ✅ Update existing company
        await updateCompanyMutation.mutateAsync({ id: Number(id), company: payload })
        toast.success("Company updated successfully!")
      } else {
        // ✅ Create new company
        await createCompanyMutation.mutateAsync(payload)
        toast.success("Company created successfully!")
        form.reset()
      }

      navigate({ to: `/${identifier}/company` })
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Operation failed.")
    }
  }

  return (
    <>
      <PageHeader showBackButton backTo={`/${identifier}/company`}>
        <p className="text-lg font-semibold">
          {isEditMode ? "Edit Company" : "Add Company"}
        </p>
      </PageHeader>

      <Main className="rounded-xl bg-white px-4 py-6">
        {loading || (isEditMode && loadingCompany) ? (
          <AddCompanySkeleton />
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-12 gap-6">
              {/* Optional Reseller */}
              {!company?.reseller_id && (
                <div className="col-span-12 sm:col-span-4">
                  <FormField
                    control={form.control}
                    name="reseller"
                    render={({ field }) => {
                     const { data: resellers = [], isLoading, isError } = useResellers()

                      return (
                        <FormItem>
                          <FormLabel>
                            Reseller Name
                          </FormLabel>

                          <FormControl>
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                              disabled={isLoading || isError}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select Reseller (optional)" />
                              </SelectTrigger>

                              <SelectContent>
                                {isLoading && (
                                  <SelectItem value="loading" disabled>
                                    Loading resellers...
                                  </SelectItem>
                                )}

                                {isError && (
                                  <SelectItem value="error" disabled>
                                    Failed to load resellers
                                  </SelectItem>
                                )}

                                {!isLoading && !isError && resellers?.length > 0 ? (
                                  resellers.map((r) => (
                                    <SelectItem key={r.id} value={String(r.id)}>
                                      {r.name}
                                    </SelectItem>
                                  ))
                                ) : (
                                  !isLoading &&
                                  !isError && (
                                    <SelectItem value="na" disabled>
                                      No resellers available
                                    </SelectItem>
                                  )
                                )}
                              </SelectContent>
                            </Select>
                          </FormControl>

                          <FormMessage className="text-red-500" />
                        </FormItem>
                      )
                    }}
                  />
                </div>
              )}
              {/* Company Name */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Company Name <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter company name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Company Email */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Company Email <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Enter company email" {...field} />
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
                      <FormControl>
                        <PhoneInputField
                          {...(field as any)}
                          control={form.control as any}
                          label={
                            <>
                              Phone Number <span className="text-red-500">*</span>
                            </>
                          }
                          placeholder="Enter Contact Number"
                          onCountryCodeChange={(code: string) =>
                            form.setValue("phone_number_country_code", code)
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone_number_country_code"
                  render={() => <FormMessage />}
                />
              </div>

              {/* Company Address */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Company Address <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter company address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Industry */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="crm_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Industry *</FormLabel>
                      <FormControl>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select industry" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="general">General</SelectItem>
                            <SelectItem value="home-builder">Home Builder</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>


              {/* Passwords only for Add */}
              {!isEditMode && (
                <>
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
                            <div className="relative">
                              <Input
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter password"
                                {...field}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute top-2.5 right-3 text-gray-500"
                              >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                              </button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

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
                            <div className="relative">
                              <Input
                                type={showConfirmPassword ? "text" : "password"}
                                placeholder="Confirm password"
                                {...field}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setShowConfirmPassword(!showConfirmPassword)
                                }
                                className="absolute top-2.5 right-3 text-gray-500"
                              >
                                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                              </button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </>
              )}

              {/* Buttons */}
              <div className="col-span-12 mt-4 flex justify-end gap-3">
                <Button type="reset" variant="outline" onClick={() => form.reset()}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    form.formState.isSubmitting ||
                    createCompanyMutation.isPending ||
                    updateCompanyMutation.isPending
                  }
                >
                  {isEditMode
                    ? updateCompanyMutation.isPending
                      ? "Updating..."
                      : "Update"
                    : createCompanyMutation.isPending
                    ? "Submitting..."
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

export default AddEditCompanyForm
