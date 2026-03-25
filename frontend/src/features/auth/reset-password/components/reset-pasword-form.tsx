"use client"

import { HTMLAttributes, useState } from "react"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslation } from "react-i18next"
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
import { api } from "@/lib/api"
import { toast } from "sonner"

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
    path: ["confirmPassword"],
  })

type PasswordFormData = z.infer<typeof passwordSchema>
type ResetFormProps = HTMLAttributes<HTMLFormElement>

// ---------------------------
// Component
// ---------------------------
export function ResetPasswordForm({ className, ...props }: ResetFormProps) {
  const { t } = useTranslation()
  const [isLoading, setIsLoading] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [success, setSuccess] = useState(false)

  const validatePassword = (password: string) => {
    if (password.length === 0) {
      return '' // No error when empty
    }
    if (password.length < 8) {
      return t('employee.validation.password_min')
    }
    if (!/(?=.*[A-Z])/.test(password)) {
      return t('employee.validation.password_upper')
    }
    if (!/(?=.*[a-z])/.test(password)) {
      return t('employee.validation.password_lower')
    }
    if (!/(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/.test(password)) {
      return t('employee.validation.password_special')
    }
    return '';
  }

  const dynamicPasswordSchema = z
    .object({
      newPassword: z.string().superRefine((val, ctx) => {
        const error = validatePassword(val);
        if (error) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: error,
          });
        }
      }),
      confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: "Confirm password must match new password",
      path: ["confirmPassword"],
    })

  const form = useForm<PasswordFormData>({
    resolver: zodResolver(dynamicPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  })

  // ---------------------------
  // Handle submit
  // ---------------------------
  async function onSubmit(data: PasswordFormData) {
    setIsLoading(true)
    setSuccess(false)

    const urlParams = new URLSearchParams(window.location.search)
    const token = urlParams.get("token")
    const work_email = urlParams.get("email")

    if (!token || !work_email) {
      toast.error("Invalid password reset link", {
        description: "The link may have expired or is incorrect.",
        duration: 3000,
      })
      setIsLoading(false)
      return
    }

    try {
      const response = await api.auth.resetPassword({
        token,
        work_email,
        password: data.newPassword,
        password_confirmation: data.confirmPassword,
      })

      toast.success("Password Reset Successful!", {
        description: response.data?.message || "You can now log in with your new password.",
        duration: 3000,
      })

      form.reset()
      setSuccess(true)
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message || "Failed to reset password. Please try again."

      toast.error("Reset Failed", {
        description: errorMessage,
        duration: 3000,
      })
    } finally {
      setIsLoading(false)
    }
  }

  // ---------------------------
  // UI
  // ---------------------------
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
          render={({ field, fieldState }) => (
            <FormItem className="space-y-1">
              <FormLabel>New Password</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Enter New Password"
                    {...field}
                    className={cn(
                      "h-[40px] w-full pr-10 border rounded-md transition-colors focus:outline-none",
                      fieldState.error
                        ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30"
                        : "focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE]"
                    )}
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
          render={({ field, fieldState }) => (
            <FormItem className="space-y-1">
              <FormLabel>Confirm Password</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Enter Confirm Password"
                    {...field}
                    className={cn(
                      "h-[40px] w-full pr-10 border rounded-md transition-colors focus:outline-none",
                      fieldState.error
                        ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30"
                        : "focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE]"
                    )}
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
        <Button type="submit" className="mt-4 bg-[#444CE7] h-11" disabled={isLoading}>
          {isLoading ? "Resetting..." : "Reset Password"}
        </Button>

        {/* Success Message */}
        {success && (
          // <div className="mt-4 p-3 bg-green-50 border border-green-200 text-green-700 text-center rounded-md">
          //    Password updated successfully!
          // </div>
          <div className="mt-4 p-3 bg-green-50 border border-green-200 text-green-700 text-center rounded-md">
            Password updated successfully! You can now{" "}
            <a href="/login" className="underline font-medium text-[#444CE7]">
              login
            </a>
            .
          </div>
        )}
      </form>
    </Form>
  )
}
