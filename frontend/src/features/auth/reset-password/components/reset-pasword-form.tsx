"use client"

import { HTMLAttributes, useState } from "react"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Eye, EyeOff } from "lucide-react"

// ---------------------------
// Schema for password fields
// ---------------------------
const passwordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, { message: "Password must be at least 6 characters" }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don’t match",
    path: ["confirmPassword"], // error shown under confirmPassword field
  })

type PasswordFormData = z.infer<typeof passwordSchema>
type ResetFormProps = HTMLAttributes<HTMLFormElement>

// ---------------------------
// Component
// ---------------------------
export function ResetPasswordForm({ className, ...props }: ResetFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [success, setSuccess] = useState(false)

  const form = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  })

  // ---------------------------
  // Handle submit
  // ---------------------------
  function onSubmit(data: PasswordFormData) {
    setIsLoading(true)
    setSuccess(false)
    console.log("Password reset data:", data)

    // Simulate API call
    setTimeout(() => {
      setIsLoading(false)
      setSuccess(true)
      form.reset()
    }, 1500)
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn("grid gap-4", className)}
        {...props}
      >
        {/* New Password */}
        <FormField
          control={form.control}
          name="newPassword"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>New Password</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    {...field}
                    className="h-[40px] w-full pr-10 border border-[#F4F3FF] focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md"
                  />
                  <button
                    type="button"
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-gray-700 focus:outline-none"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Confirm Password */}
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>Confirm Password</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm password"
                    {...field}
                    className="h-[40px] w-full pr-10 border border-[#F4F3FF] focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md"
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-gray-700 focus:outline-none"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Submit Button */}
        <Button type="submit" className="mt-4 bg-[#444CE7]" disabled={isLoading}>
          {isLoading ? "Resetting..." : "Reset Password"}
        </Button>

        {/* Success Message */}
        {success && (
          <p className="text-green-600 text-sm mt-2 text-center">
            Password updated successfully!
          </p>
        )}
      </form>
    </Form>
  )
}
