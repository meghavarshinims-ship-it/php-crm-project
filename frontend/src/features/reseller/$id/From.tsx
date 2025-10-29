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
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/ui/page-header"
import { Main } from "@/components/layout/main"
import { useParams } from "@tanstack/react-router"

// ✅ Validation Schema
const resellerSchema = z
  .object({
    resellerName: z.string().nonempty("Reseller Name is required"),
    contactPerson: z.string().nonempty("Contact Person is required"),
    phone: z
      .string()
      .nonempty("Phone Number is required")
      .regex(/^[0-9]{10}$/, "Phone number must be 10 digits"),
    email: z.string().nonempty("Email is required").email("Invalid email address"),
    logo: z
      .any()
      .refine((file) => file && file.length === 1, "Reseller logo is required")
      .refine(
        (file) =>
          file && ["image/png", "image/jpeg", "image/jpg"].includes(file[0]?.type),
        "Logo must be a PNG or JPG"
      ),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters long"),
    confirmPassword: z.string().nonempty("Confirm Password is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

type ResellerFormValues = z.infer<typeof resellerSchema>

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
    },
  })

  const { identifier } = useParams({ strict: false })

  const onSubmit = (data: ResellerFormValues) => {
    console.log("Reseller Data Submitted:", data)
  }

  return (
    <>
      <PageHeader showBackButton backTo={`/${identifier}/reseller`}>
        <p className="text-lg font-semibold">Add Reseller</p>
      </PageHeader>

      <Main className="bg-white px-4 py-6 rounded-xl">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid grid-cols-12 gap-6"
          >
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
                        maxLength={10}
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
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Submitting..." : "Submit"}
              </Button>
            </div>
          </form>
        </Form>
      </Main>
    </>
  )
}

export default AddResellerForm
