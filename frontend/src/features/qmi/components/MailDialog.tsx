"use client"

import { z } from "zod"
import { FieldValues, UseFormRegister, Path, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

// Schema validation
const formSchema = z.object({
  name: z.string().min(1, "E-Mail Name is required"),
  subject: z.string().min(1, "Subject is required"),
  message: z.string().min(1, "Description is required"),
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
  type = "text",
}: FieldProps<T>) {
  return (
    <div className="flex flex-col space-y-2">
      <Label htmlFor={String(id)}>{label}</Label>
      {isTextarea ? (
        <Textarea
          id={String(id)}
          rows={4}
          placeholder={label}
          {...register(id as unknown as Path<T>)} // safe cast
        />
      ) : (
        <Input
          id={String(id)}
          type={type}
          placeholder={label}
          {...register(id as unknown as Path<T>)} // safe cast
        />
      )}
      {error && <p className="text-sm text-red-500">{error.message}</p>}
    </div>
  )
}

export function MailDialog() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
  })

  const onSubmit = (data: FormValues) => {
    console.log("Mail form data:", data)
    alert(`Mail Sent!\n\nName: ${data.name}\nSubject: ${data.subject}\nMessage: ${data.message}`)
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="flex items-center" title="Send Email">
          <Mail className="h-5 w-5" />
        </button>
      </DialogTrigger>

      <DialogContent className="fixed flex max-h-[90vh] flex-col p-0 gap-0">
        {/* Header */}
        <DialogHeader className="p-4">
          <DialogTitle>Send Email</DialogTitle>
        </DialogHeader>

        {/* Scrollable form */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-auto p-4 space-y-4">
          <Field<FormValues> label="To E-Mail" id="name" register={register} error={errors.name} />
          <Field<FormValues> label="Subject" id="subject" register={register} error={errors.subject} />
          <Field<FormValues> label="Description" id="message" register={register} error={errors.message} isTextarea />
        </form>

        {/* Footer / Send button */}
        <div className="p-4 ml-auto">
          <Button type="submit" onClick={handleSubmit(onSubmit)}>
            Send
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
