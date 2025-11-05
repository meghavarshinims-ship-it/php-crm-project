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

const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*])/  

export const companySchema = z
  .object({
    name: z.string().nonempty("Company name is required"),
    email: z.string().email("Email address is required"),
    phone: z
      .string()
      .nonempty("Phone Number is required")
      .transform((val) => val.replace(/\D/g, ""))
      .refine((val) => val.length >= 7 && val.length <= 15, {
        message: "Phone number must be between 7 and 15 digits",
      }),
    address: z.string().nonempty("Company address is required"),
    password: z
      .string()
      .optional()
      .refine(
        (val) => !val || passwordRegex.test(val),
        "Password must contain at least one uppercase letter and one special character"
      ),
    confirmPassword: z.string().optional(),
    reseller: z.string().optional(),
    reseller_id: z.number().optional(),
    crm_type: z.string().optional(),
    contact_person: z.string().nonempty("Contact person is required"),
    status: z.string().optional(),
    timezone_id: z.number().optional(),
    logo: z.any().optional(),
  })
  .refine(
    (data) => !data.password || data.password === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  )
type CompanyFormValues = z.infer<typeof companySchema>

const AddEditCompanyForm: React.FC = () => {
  const { id, identifier } = useParams({ strict: false }) as { id?: string; identifier: string }
  const isEditMode = id && id !== "add" ? Number(id) : null
  const navigate = useNavigate()
  const { company } = useAuth()
  const { data: existingCompany, isLoading: loadingCompany } = useCompany(Number(id))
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
      contact_person: "",
      crm_type: "default",
      logo: null,
    },
  })

  const [loading, setLoading] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    setLoading(true)
    if (existingCompany && isEditMode) {
      form.reset({
        name: existingCompany.name || "",
        email: existingCompany.email || "",
        phone: existingCompany.phone || "",
        address: existingCompany.address || "",
        reseller_id: existingCompany.reseller_id || undefined,
        crm_type: existingCompany.crm_type || "general",
        contact_person: existingCompany.contact_person || "",
        status: existingCompany.status || "active",
        timezone_id: existingCompany.timezone_id || 1,
        logo: null,
      })
    }
    setLoading(false)
  }, [existingCompany, isEditMode, form])

  const onSubmit = async (data: CompanyFormValues) => {
  try {
    let payload: CompanyCreatePayload | FormData;

    if (data.logo) {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append("name", data.name);
      formData.append("email", data.email);
      formData.append("phone", data.phone);
      formData.append("address", data.address);
      formData.append("identifier", data.name.toLowerCase().replace(/\s+/g, ""));
      formData.append("crm_type", data.crm_type || "default");
      formData.append("contact_person", data.contact_person);
      formData.append("status", "active");
      formData.append("timezone_id", "1");
      formData.append("reseller_id", String(data.reseller ? Number(data.reseller) : company?.reseller_id));
      if (data.password) formData.append("password", data.password);
      formData.append("logo", data.logo); // ✅ add file
      payload = formData;
    } else {
      // Send as JSON when no file
      payload = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        address: data.address,
        identifier: data.name.toLowerCase().replace(/\s+/g, ""),
        crm_type: data.crm_type || "default",
        contact_person: data.contact_person,
        status: "active",
        timezone_id: 1,
        reseller_id: data.reseller ? Number(data.reseller) : company?.reseller_id,
        password: data.password,
      };
    }

    // Create or Update
    if (isEditMode && id) {
      await updateCompanyMutation.mutateAsync({ id: Number(id), company: payload });
    } else {
      await createCompanyMutation.mutateAsync(payload);
      form.reset();
    }

    navigate({ to: `/${identifier}/company` });
  } catch (error: any) {
    const response = error?.response?.data;
    if (response?.errors) {
      Object.entries(response.errors).forEach(([field, messages]) => {
        form.setError(field as keyof CompanyFormValues, {
          type: "server",
          message: (messages as string[])[0],
        });
      });
      return;
    }
    toast.error(response?.message || "Operation failed.", { duration: 3000 });
  }
};

  return (
    <>
      <PageHeader showBackButton backTo={`/${identifier}/company`}>
        <p className="text-lg font-semibold">{isEditMode ? "Edit Company" : "Add Company"}</p>
      </PageHeader>

      <Main className="rounded-xl bg-white px-4 py-6">
        {loading || (isEditMode && loadingCompany) ? (
          <AddCompanySkeleton />
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-12 gap-6">

              

              {/* Reseller */}
              {!company?.reseller_id && (
                <div className="col-span-12 sm:col-span-4">
                  <FormField
                    control={form.control}
                    name="reseller"
                    render={({ field }) => {
                      const { data: resellers = [], isLoading, isError } = useResellers()
                      return (
                        <FormItem>
                          <FormLabel>Reseller Name</FormLabel>
                          <FormControl>
                            <Select value={field.value} onValueChange={field.onChange} disabled={isLoading || isError}>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select Reseller (optional)" />
                              </SelectTrigger>
                              <SelectContent>
                                {isLoading && <SelectItem value="loading" disabled>Loading resellers...</SelectItem>}
                                {isError && <SelectItem value="error" disabled>Failed to load resellers</SelectItem>}
                                {!isLoading && !isError && resellers?.length > 0 ? (
                                  resellers.map((r) => (
                                    <SelectItem key={r.id} value={String(r.id)}>
                                      {r.name}
                                    </SelectItem>
                                  ))
                                ) : (
                                  <SelectItem value="na" disabled>No resellers available</SelectItem>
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
                      <FormLabel>Company Name <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input placeholder="Enter company name" {...field} /></FormControl>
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
                      <FormLabel>Company Email <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input type="email" placeholder="Enter company email" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

            {/* Contact Person (Added Field) */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="contact_person"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Person <span className="text-red-500">*</span></FormLabel>
                      <FormControl>
                        <Input placeholder="Enter contact person" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              {/* Phone */}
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
                          label={<>Phone Number <span className="text-red-500">*</span></>}
                          placeholder="Enter Contact Number"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Address */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Address <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input placeholder="Enter company address" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              {/* Company Logo (Optional) */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="logo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Logo</FormLabel>
                      <FormControl>
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={(e) => field.onChange(e.target.files?.[0])}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Industry (crm_type) */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="crm_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Industry</FormLabel>
                      <FormControl>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select industry" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="default">General</SelectItem>
                            <SelectItem value="home_builder">Home Builder</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Passwords only in Add mode */}
              {!isEditMode && (
                <>
                  <div className="col-span-12 sm:col-span-4">
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input type={showPassword ? "text" : "password"} placeholder="Enter password" {...field} />
                              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute top-2.5 right-3 text-gray-500">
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
                          <FormLabel>Confirm Password <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input type={showConfirmPassword ? "text" : "password"} placeholder="Confirm password" {...field} />
                              <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute top-2.5 right-3 text-gray-500">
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
                    ? updateCompanyMutation.isPending ? "Updating..." : "Update"
                    : createCompanyMutation.isPending ? "Submitting..." : "Submit"}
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
