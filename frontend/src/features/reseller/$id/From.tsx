import React, { useEffect, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { Main } from '@/components/layout/main'
import {
  useCreateReseller,
  useUpdateReseller,
  useReseller,
} from '../hooks/useReseller'
import { PhoneInputField } from '@/features/contacts/ClientDetail/ClientDetailform'

// ==========================
// Skeleton Loader
// ==========================
export function AddResellerSkeleton() {
  return (
    <Card className='w-full rounded-xl bg-white shadow-sm'>
      <CardContent className='grid grid-cols-12 gap-6 space-y-6 p-6'>
        {[...Array(8)].map((_, i) => (
          <div key={i} className='col-span-12 sm:col-span-4'>
            <Skeleton className='mb-2 h-5 w-40' />
            <Skeleton className='h-10 w-full rounded-md' />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

// ==========================
// Validation Schema
// ==========================
const resellerSchema = z
  .object({
    resellerName: z.string().nonempty('Reseller Name is required'),
    contactPerson: z.string().nonempty('Contact Person is required'),
    phone_number: z
      .string()
      .nonempty('Phone Number is required')
      .transform((val) => val.replace(/\D/g, ''))
      .refine((val) => val.length >= 10 && val.length <= 15, {
        message: 'Phone number must be between 10 and 15 digits',
      }),
    email: z
      .string()
      .nonempty('Email is required')
      .email('Invalid email address'),
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
    phone_number_country_code: z.string().optional(),
    reseller_logo: z.any().optional(),
  })
  .refine((data) => !data.password || data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type ResellerFormValues = z.infer<typeof resellerSchema>

// ==========================
// Add/Edit Reseller Form
// ==========================
const AddResellerForm: React.FC = () => {
  const { identifier, id } = useParams({ strict: false })
  const resellerId = id && id !== 'add' ? Number(id) : null
  const navigate = useNavigate()
  const form = useForm<ResellerFormValues>({
    resolver: zodResolver(resellerSchema),
    defaultValues: {
      resellerName: '',
      contactPerson: '',
      phone_number: '',
      email: '',
      password: '',
      confirmPassword: '',
      phone_number_country_code: '',
      reseller_logo: undefined,
    },
  })

  const [loading, setLoading] = useState(false)
  const createMutation = useCreateReseller()
  const updateMutation = useUpdateReseller()
  const { data: resellerData, isLoading: isFetching } = useReseller(
    resellerId || 0
  )

  useEffect(() => {
    if (resellerId && resellerData) {
      form.reset({
        resellerName: resellerData.name || '',
        contactPerson: resellerData.contact_person || '',
        phone_number: resellerData.phone_number || '',
        email: resellerData.email || '',
      })
    }
  }, [resellerId, resellerData, form])

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => setLoading(false), 500)
    return () => clearTimeout(timer)
  }, [])

  const onSubmit = async (data: ResellerFormValues) => {
    const formData = new FormData()
    formData.append('name', data.resellerName)
    formData.append('contact_person', data.contactPerson)
    formData.append('phone_number', data.phone_number)
    formData.append('email', data.email)

    if (data.password) {
      formData.append('password', data.password)
      formData.append('password_confirmation', data.confirmPassword || '')
    }

    if (data.phone_number_country_code)
      formData.append(
        'phone_number_country_code',
        data.phone_number_country_code
      )

    if (data.reseller_logo) formData.append('reseller_logo', data.reseller_logo)

    try {
      if (resellerId) {
        formData.append('_method', 'PUT')
        await updateMutation.mutateAsync({ id: resellerId, reseller: formData })
      } else {
        await createMutation.mutateAsync(formData)
      }

      form.reset()
      navigate({ to: `/${identifier}/reseller` })
    } catch (error: any) {
      const apiErrors = error?.response?.data?.errors
      const message = error?.response?.data?.message || 'Operation failed.'
      toast.error(message)
      if (apiErrors) {
        Object.entries(apiErrors).forEach(([field, messages]) => {
          form.setError(field as keyof ResellerFormValues, {
            type: 'manual',
            message: Array.isArray(messages) ? messages[0] : String(messages),
          })
        })
      }
    }
  }

  const isSubmitting =
    form.formState.isSubmitting ||
    createMutation.isPending ||
    updateMutation.isPending

  return (
    <>
      <PageHeader showBackButton backTo='/reseller'>
        <p className='text-lg font-semibold'>
          {resellerId ? 'Edit Reseller' : 'Add Reseller'}
        </p>
      </PageHeader>

      <Main className='rounded-xl bg-white px-4 py-6'>
        {loading || isFetching ? (
          <AddResellerSkeleton />
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className='grid grid-cols-12 gap-6'
            >
              {/* Reseller Name */}
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='resellerName'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Reseller Name <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder='Enter reseller name' {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Contact Person */}
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='contactPerson'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Contact Person <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder='Enter contact person' {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Phone Number */}
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='phone_number'
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <PhoneInputField
                          {...(field as any)}
                          control={form.control as any}
                          label={
                            <>
                              Phone Number{' '}
                              <span className='text-red-500'>*</span>
                            </>
                          }
                          placeholder='Enter Contact Number'
                          onCountryCodeChange={(code: string) =>
                            form.setValue('phone_number_country_code', code)
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Email */}
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='email'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Email <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type='email'
                          placeholder='Enter email address'
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* ✅ Only Reseller Logo */}
              <div className='col-span-12 sm:col-span-4'>
                <FormItem>
                  <FormLabel>Reseller Logo</FormLabel>
                  <FormControl>
                    <Input
                      type='file'
                      accept='image/*'
                      onChange={(e) =>
                        form.setValue('reseller_logo', e.target.files?.[0])
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </div>

              {/* Password Fields */}
              {!resellerId && (
                <>
                  <div className='col-span-12 sm:col-span-4'>
                    <FormField
                      control={form.control}
                      name='password'
                      render={({ field }) => {
                        const [showPassword, setShowPassword] =
                          React.useState(false)
                        return (
                          <FormItem>
                            <FormLabel>
                              Password <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <div className='relative'>
                                <Input
                                  type={showPassword ? 'text' : 'password'}
                                  placeholder='Enter password'
                                  {...field}
                                />
                                <button
                                  type='button'
                                  onClick={() =>
                                    setShowPassword((prev) => !prev)
                                  }
                                  className='absolute top-1/2 right-3 -translate-y-1/2 text-gray-500 hover:text-gray-700'
                                >
                                  {showPassword ? (
                                    <EyeOff className='h-5 w-5' />
                                  ) : (
                                    <Eye className='h-5 w-5' />
                                  )}
                                </button>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>

                  <div className='col-span-12 sm:col-span-4'>
                    <FormField
                      control={form.control}
                      name='confirmPassword'
                      render={({ field }) => {
                        const [showConfirmPassword, setShowConfirmPassword] =
                          React.useState(false)
                        return (
                          <FormItem>
                            <FormLabel>
                              Confirm Password{' '}
                              <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <div className='relative'>
                                <Input
                                  type={
                                    showConfirmPassword ? 'text' : 'password'
                                  }
                                  placeholder='Confirm password'
                                  {...field}
                                />
                                <button
                                  type='button'
                                  onClick={() =>
                                    setShowConfirmPassword((prev) => !prev)
                                  }
                                  className='absolute top-1/2 right-3 -translate-y-1/2 text-gray-500 hover:text-gray-700'
                                >
                                  {showConfirmPassword ? (
                                    <EyeOff className='h-5 w-5' />
                                  ) : (
                                    <Eye className='h-5 w-5' />
                                  )}
                                </button>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                </>
              )}

              {/* Buttons */}
              <div className='col-span-12 mt-4 flex justify-end gap-3'>
                <Button
                  type='reset'
                  variant='outline'
                  onClick={() => form.reset()}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type='submit' disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Loading...'
                    : resellerId
                    ? 'Update'
                    : 'Submit'}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </Main>
    </>
  )
}
export default AddResellerForm
