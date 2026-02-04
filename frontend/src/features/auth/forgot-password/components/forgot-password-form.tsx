'use client'

import { HTMLAttributes, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { api } from '@/lib/api' // Correct import
import { Link } from '@tanstack/react-router'

type ForgotFormProps = HTMLAttributes<HTMLFormElement>

// ✅ Schema updated to use "work_email" (matches backend)
const formSchema = z.object({
  work_email: z
    .string()
    .min(1, { message: 'Please enter your work email' })
    .email({ message: 'Invalid email address' }),
})

export function ForgotPasswordForm({ className, ...props }: ForgotFormProps) {
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { work_email: '' },
  })

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    setIsLoading(true)
    try {
      // ✅ Now sends { work_email: "..." }
      const response = await api.auth.forgotPassword(data)

      toast.success('Email Sent!', {
        description:
          response.data?.message || 'Check your inbox for reset instructions.',
        duration: 3000,
      })

      form.reset()
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Something went wrong. Please try again.'

      toast.error('Please enter a valid email address', {
        description: errorMessage,
        duration: 3000,
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-2', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='work_email'
          render={({ field }) => (
            <FormItem className='space-y-1'>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  placeholder='Enter Email Address'
                  {...field}
                  className='h-[40px] w-full border border-[#F4F3FF] focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md'
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button className='mt-5 bg-[#444CE7]' disabled={isLoading}>
          {isLoading ? 'Sending...' : 'Send'}
        </Button>

        <div className="text-center mt-4">
          <Link
            to={`/login` as any}
            className="text-[#444CE7] text-right text-sm font-medium hover:text-black transition-colors underline underline-offset-4"
          >
            Back to Login
          </Link>
        </div>
      </form>
    </Form>
  )
}
