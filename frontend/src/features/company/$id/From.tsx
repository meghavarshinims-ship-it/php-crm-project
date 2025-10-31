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
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { Eye, EyeOff } from "lucide-react"  // 👈 added
import { useCreateCompany } from "../hooks/useCompany"

// ==========================
// Skeleton Loader
// ==========================
export function AddCompanySkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="space-y-6 p-6 grid grid-cols-12 gap-6">
        {[...Array(7)].map((_, i) => (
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
    companyName: z.string().nonempty("Company name is required"),
    companyEmail: z.string().email("Invalid email address"),
    phoneNumber: z
      .string()
      .nonempty("Phone number is required")
      .transform((val) => val.replace(/\D/g, ""))
      .refine((val) => val.length >= 8 && val.length <= 15, {
        message: "Phone number must be between 8 and 15 digits",
      }),
    companyAddress: z.string().nonempty("Company address is required"),
    industry: z.enum(["general", "home-builder"], {
      required_error: "Industry is required",
    }),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[a-z]/, "Must contain at least one lowercase letter")
      .regex(/[0-9]/, "Must contain at least one number")
      .regex(/[@$!%*?&#]/, "Must contain at least one special character"),
    confirmPassword: z.string().nonempty("Confirm password is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

type CompanyFormValues = z.infer<typeof companySchema>

// ==========================
// Add Company Form
// ==========================
const AddCompanyForm: React.FC = () => {
  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      companyName: "",
      companyEmail: "",
      phoneNumber: "",
      companyAddress: "",
      industry: undefined,
      password: "",
      confirmPassword: "",
    },
  })

  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false) // 👈 added
  const [showConfirmPassword, setShowConfirmPassword] = useState(false) // 👈 added

  const { identifier } = useParams({ strict: false })
  const createCompanyMutation = useCreateCompany()

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => setLoading(false), 500)
    return () => clearTimeout(timer)
  }, [])

  // ✅ Submit Handler
  const onSubmit = async (data: CompanyFormValues) => {
    try {
      const payload = {
        company_name: data.companyName,
        company_email: data.companyEmail,
        mobile_number: data.phoneNumber,
        company_address: data.companyAddress,
        industry: data.industry,
        password: data.password,
        }
      await createCompanyMutation.mutateAsync(payload)
      toast.success("Company created successfully!")
      form.reset()
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to create company.")
    }
  }

  return (
    <>
      <PageHeader showBackButton backTo={`/${identifier}/company`}>
        <p className="text-lg font-semibold">Add Company</p>
      </PageHeader>

      <Main className="bg-white px-4 py-6 rounded-xl">
        {loading ? (
          <AddCompanySkeleton />
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="grid grid-cols-12 gap-6"
            >
              {/* Company Name */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="companyName"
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
                  name="companyEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Company Email <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter company email" type="email" {...field} />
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
                  name="phoneNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Phone Number <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter phone number"
                          type="tel"
                          maxLength={15}
                          {...field}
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
                  name="companyAddress"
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

              {/* Industry Dropdown */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="industry"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Industry <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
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

              {/* Password */}
              <div className="col-span-12 sm:col-span-4 relative">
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
                            placeholder="Enter password"
                            type={showPassword ? "text" : "password"}
                            {...field}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((p) => !p)}
                            className="absolute right-3 top-2.5 text-gray-500"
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

              {/* Confirm Password */}
              <div className="col-span-12 sm:col-span-4 relative">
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
                            placeholder="Confirm password"
                            type={showConfirmPassword ? "text" : "password"}
                            {...field}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((p) => !p)}
                            className="absolute right-3 top-2.5 text-gray-500"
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
                    form.formState.isSubmitting || createCompanyMutation.isPending
                  }
                >
                  {createCompanyMutation.isPending ? "Submitting..." : "Submit"}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </Main>
    </>
  )
}

export default AddCompanyForm
