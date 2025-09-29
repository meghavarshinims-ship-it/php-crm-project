'use client'

import { z } from 'zod'
import { FieldValues, UseFormRegister, Path, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail } from 'lucide-react'
import { toast } from 'sonner'
import { downloadQmiPdf, sendQmiEmail } from '@/api/QMI'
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

// or your preferred toast library

// Schema validation with trim first
const formSchema = z.object({
  email: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, 'Email is required')
    .refine(
      (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      'Please enter a valid email address'
    ),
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
}

function Field<T extends FieldValues>({
  label,
  id,
  register,
  error,
  isTextarea = false,
  type = 'text',
}: FieldProps<T>) {
  return (
    <div className='flex flex-col space-y-2'>
      <Label htmlFor={String(id)}>{label}</Label>
      {isTextarea ? (
        <Textarea
          id={String(id)}
          rows={4}
          placeholder={label}
          {...register(id as unknown as Path<T>)}
        />
      ) : (
        <Input
          id={String(id)}
          type={type}
          placeholder={label}
          {...register(id as unknown as Path<T>)}
        />
      )}
      {error && <p className='text-sm text-red-500'>{error.message}</p>}
    </div>
  )
}

interface MailDialogProps {
  qmiLot: {
    id: number
    lot_number?: string
    community?: {
      name?: string
    }
  }
}

export function MailDialog({ qmiLot }: MailDialogProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      subject: '',
      message: '',
    },
  })

  const onSubmit = async (data: FormValues) => {
    try {
      const loadingToast = toast.loading('Sending email...')

      // Prepare email data
      const emailData = {
        to_email: data.email,
        subject: data.subject,
        message: data.message,
        qmi_lot_id: qmiLot.id,
      }

      // Send email (PDF generation and attachment handled by backend)
      const response = await sendQmiEmail(emailData)

      // Dismiss loading toast and show success
      toast.dismiss(loadingToast)

      if (response.success) {
        toast.success(response.message, {
          duration: 3000,
        })
      } else {
        toast.error(response.message, {
          duration: 3000,
        })
      }

      // Reset form after successful submission
      reset()
    } catch (error: any) {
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

  return (
    <Dialog
      onOpenChange={(open) => {
        // Reset form when dialog is closed
        if (!open) {
          resetForm()
        }
      }}
    >
      <DialogTrigger asChild>
        <button className='flex items-center' title='Send Email'>
          <Mail className='h-5 w-5' />
        </button>
      </DialogTrigger>

      <DialogContent className='fixed flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-[500px]'>
        {/* Header */}
        <DialogHeader className='p-4 pb-0'>
          <DialogTitle>Send QMI Details via Email</DialogTitle>
        </DialogHeader>

        {/* Scrollable form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className='flex-1 space-y-4 overflow-auto p-4'
        >
          <Field<FormValues>
            label='To Email'
            id='email'
            register={register}
            error={errors.email}
            type='email'
          />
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
        </form>

        {/* Footer / Send button */}
        <div className='flex justify-end gap-3 p-4 pt-0'>
          <Button
            type='button'
            variant='outline'
            onClick={resetForm}
            disabled={isSubmitting}
          >
            Reset
          </Button>
          <Button
            type='submit'
            onClick={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Sending...' : 'Send Email'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
