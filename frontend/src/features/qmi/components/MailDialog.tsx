'use client'

import { useState } from 'react'
import { z } from 'zod'
import { FieldValues, UseFormRegister, Path, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail } from 'lucide-react'
import { sendQmiEmail } from '@/api/QMI'
import { toast } from '@/lib/toast-utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

// Schema validation with multiple email support
const formSchema = z.object({
  email: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, 'Email is required')
    .refine((val) => {
      // Split by comma and trim each email
      const emails = val
        .split(',')
        .map((email) => email.trim())
        .filter((email) => email.length > 0)

      // Check if we have at least one email
      if (emails.length === 0) return false

      // Validate each email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      return emails.every((email) => emailRegex.test(email))
    }, 'Please enter valid email addresses. Separate multiple emails with commas.'),
  subject: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, 'Subject is required')
    .refine((val) => val.length <= 50, 'Subject must be 50 characters or less'),
  message: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, 'Description is required')
    .refine(
      (val) => val.length <= 350,
      'Description must be 350 characters or less'
    ),
})

type FormValues = z.infer<typeof formSchema>

// Reusable Field component
type FieldProps<T extends FieldValues> = {
  label: string
  id: keyof T
  register: UseFormRegister<T>
  error?: { message?: string }
  isTextarea?: boolean
  type?: string
  placeholder?: string
}

function Field<T extends FieldValues>({
  label,
  id,
  register,
  error,
  isTextarea = false,
  type = 'text',
  placeholder,
}: FieldProps<T>) {
  return (
    <div className='flex flex-col space-y-2'>
      <Label htmlFor={String(id)}>{label}</Label>
      {isTextarea ? (
        <Textarea
          id={String(id)}
          rows={4}
          placeholder={placeholder || label}
          {...register(id as unknown as Path<T>)}
        />
      ) : (
        <Input
          id={String(id)}
          type={type}
          placeholder={placeholder || label}
          {...register(id as unknown as Path<T>)}
        />
      )}
      {error && <p className='text-sm text-red-500'>{error.message}</p>}
    </div>
  )
}

interface MailDialogProps {
  qmiLot?: {
    id: number
    lot_number?: string
    community?: {
      name?: string
    }
  }
  selectedQmiLots?: number[]
  isMultiple?: boolean
  trigger?: React.ReactNode
}

export function MailDialog({
  qmiLot,
  selectedQmiLots = [],
  isMultiple = false,
  trigger,
}: MailDialogProps) {
  const [isOpen, setIsOpen] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      subject: '',
      message: '',
    },
  })

  // Watch the email field to show current state
  const emailValue = watch('email')

  const onSubmit = async (data: FormValues) => {
    const loadingToast = toast.loading(
      isMultiple
        ? `Sending emails for ${selectedQmiLots.length} lot(s)...`
        : 'Sending email...'
    )

    try {
      // Prepare email data - support both single and multiple lots
      const emailData: any = {
        to_email: data.email,
        subject: data.subject,
        message: data.message,
      }

      // Add the correct field based on single/multiple mode
      if (isMultiple) {
        emailData.qmi_lot_ids = selectedQmiLots
      } else {
        emailData.qmi_lot_id = qmiLot?.id
      }

      console.log('Sending email data:', emailData)

      // Send email (PDF generation and attachment handled by backend)
      const response = await sendQmiEmail(emailData)

      // Dismiss loading toast
      toast.dismiss(loadingToast)

      if (response.success) {
        toast.success(response.message, {
          duration: 3000,
        })
        // Reset form after successful submission
        reset()
        // Close the modal only on success
        setIsOpen(false)
      } else {
        toast.error(response.message, {
          duration: 3000,
        })
      }
    } catch (error: any) {
      // Dismiss loading toast on error too
      toast.dismiss(loadingToast)

      console.error('Error in email process:', error)
      toast.error(
        error.response?.data?.message ||
          'Failed to send email. Please try again.',
        {
          duration: 3000,
        }
      )
    }
  }

  // Function to reset form completely
  const resetForm = () => {
    reset({
      email: '',
      subject: '',
      message: '',
    })
  }

  // Helper to show current email count
  const getEmailCount = () => {
    if (!emailValue) return 0
    const emails = emailValue
      .split(',')
      .map((email) => email.trim())
      .filter((email) => email.length > 0)
    return emails.length
  }

  // Get title based on mode
  const getDialogTitle = () => {
    if (isMultiple) {
      return `Send QMI Details for ${selectedQmiLots.length} Selected Lot(s)`
    }
    return `Send QMI Details for Lot ${qmiLot?.lot_number || ''}`
  }

  // Get button text based on mode
  const getButtonText = () => {
    if (isSubmitting) return 'Sending...'
    if (isMultiple) return `Send to ${selectedQmiLots.length} Lot(s)`
    return 'Send Email'
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open)
        if (!open) {
          resetForm()
        }
      }}
    >
      <DialogTrigger asChild>
        {trigger || (
          <button className='flex items-center' title='Send Email'>
            <Mail className='h-5 w-5' />
          </button>
        )}
      </DialogTrigger>

      <DialogContent className='fixed flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-[500px]'>
        {/* Header */}
        <DialogHeader className='p-4 pb-0'>
          <DialogTitle>{getDialogTitle()}</DialogTitle>
        </DialogHeader>

        {/* Scrollable form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className='flex-1 space-y-4 overflow-auto p-4'
        >
          <div className='flex flex-col space-y-2'>
            <div className='flex items-center justify-between'>
              <Label htmlFor='email'>To Email</Label>
              {getEmailCount() > 0 && (
                <span className='text-muted-foreground text-xs'>
                  {getEmailCount()} email{getEmailCount() > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <Input
              id='email'
              type='text'
              placeholder='email1@example.com, email2@example.com'
              {...register('email')}
            />
            {errors.email && (
              <p className='text-sm text-red-500'>{errors.email.message}</p>
            )}
            <p className='text-muted-foreground text-xs'>
              Separate multiple emails with commas
            </p>
          </div>

          <Field<FormValues>
            label='Subject'
            id='subject'
            register={register}
            error={errors.subject}
          />
          <Field<FormValues>
            label='Message'
            id='message'
            register={register}
            error={errors.message}
            isTextarea
          />

          {/* Selected lots info for multiple mode */}
          {isMultiple && (
            <div className='rounded-md bg-gray-50 p-3'>
              <p className='text-sm font-medium'>Selected Lots:</p>
              <p className='text-muted-foreground text-sm'>
                {selectedQmiLots.length} lot(s) will receive this email
              </p>
            </div>
          )}

          {/* Footer / Send button */}
          <div className='flex justify-end gap-3 pt-4'>
            <Button
              type='button'
              variant='outline'
              onClick={resetForm}
              disabled={isSubmitting}
            >
              Reset
            </Button>
            <Button type='submit' disabled={isSubmitting}>
              {getButtonText()}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
