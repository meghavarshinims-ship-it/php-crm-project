import React, { useEffect, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { Main } from '@/components/layout/main'
import { useCreateReseller, useUpdateReseller, useReseller } from '../hooks/useReseller'

// ==========================
// Skeleton Loader
// ==========================
export function AddResellerSkeleton() {
  return (
    <Card className='w-full rounded-xl bg-white shadow-sm'>
      <CardContent className='grid grid-cols-12 gap-6 space-y-6 p-6'>
        {[...Array(9)].map((_, i) => (
          <div key={i} className='col-span-12 sm:col-span-4'>
            <Skeleton className='mb-2 h-5 w-40' />
            <Skeleton className='h-10 w-full rounded-md' />
          </div>
        ))}
        <div className='col-span-12 mt-4 flex justify-end'>
          <Skeleton className='h-10 w-24 rounded-md' />
          <Skeleton className='ml-4 h-10 w-24 rounded-md' />
        </div>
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
    phone: z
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
    logo: z
      .any()
      .refine((file) => !file || file.length === 1, 'Reseller logo is required')
      .optional(),
    password: z.string().min(6, 'Password must be at least 6 characters long').optional(),
    confirmPassword: z.string().optional(),
    companies: z.array(z.string()).min(1, 'Select at least one company'),
  })
  .refine(
    (data) => !data.password || data.password === data.confirmPassword,
    {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    }
  )

type ResellerFormValues = z.infer<typeof resellerSchema>

// ==========================
// Add/Edit Reseller Form
// ==========================
const AddResellerForm: React.FC = () => {
  const { id, identifier } = useParams({ strict: false })
  const resellerId = id && id !== 'add' ? Number(id) : null

  const form = useForm<ResellerFormValues>({
    resolver: zodResolver(resellerSchema),
    defaultValues: {
      resellerName: '',
      contactPerson: '',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
      companies: [],
    },
  })

  const [loading, setLoading] = useState(false)
  const createMutation = useCreateReseller()
  const updateMutation = useUpdateReseller()
  const { data: resellerData, isLoading: isFetching } = useReseller(resellerId || 0)

  // Load reseller data if editing
  useEffect(() => {
    if (resellerId && resellerData) {
      form.reset({
        resellerName: resellerData.name || '',
        contactPerson: resellerData.contact_person || '',
        phone: resellerData.phone_number || '',
        email: resellerData.email || '',
        companies: [], // Replace with fetched company data if needed
      })
    }
  }, [resellerId, resellerData, form])

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => setLoading(false), 500)
    return () => clearTimeout(timer)
  }, [])

  // ✅ Submit Handler
  const onSubmit = async (data: ResellerFormValues) => {
    const formData = new FormData()
    formData.append('name', data.resellerName)
    formData.append('contact_person', data.contactPerson)
    formData.append('phone_number', data.phone)
    formData.append('email', data.email)
    if (data.logo?.[0]) formData.append('reseller_logo', data.logo[0])
    if (data.password) {
      formData.append('password', data.password)
      formData.append('password_confirmation', data.confirmPassword || '')
    }
    formData.append('employee_id', 're003')

    try {
      if (resellerId) {
        await updateMutation.mutateAsync({ id: resellerId, reseller: formData })
        toast.success('Reseller updated successfully!')
      } else {
        await createMutation.mutateAsync(formData)
        toast.success('Reseller created successfully!')
      }
      form.reset()
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Operation failed.')
    }
  }

  const isSubmitting =
    form.formState.isSubmitting ||
    createMutation.isPending ||
    updateMutation.isPending

  return (
    <>
      <PageHeader showBackButton backTo={`/${identifier}/reseller`}>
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
              {/* Companies (Hidden) */}
              <div className='col-span-12 sm:col-span-4 hidden'>
                <FormField
                  control={form.control}
                  name='companies'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Companies <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant='outline'
                              role='combobox'
                              className='max-h-[80px] w-full justify-between overflow-y-auto py-0'
                            >
                              {field.value?.length > 0 ? (
                                <div className='flex flex-wrap gap-1'>
                                  {field.value.map((val: string) => (
                                    <span
                                      key={val}
                                      className='rounded-md bg-gray-100 px-2 py-0.5 text-sm'
                                    >
                                      {val}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className='text-muted-foreground'>
                                  Select companies
                                </span>
                              )}
                            </Button>
                          </PopoverTrigger>

                          <PopoverContent className='w-[var(--radix-popover-trigger-width)] p-2'>
                            <div className='flex flex-col space-y-1'>
                              {[
                                'Company A',
                                'Company B',
                                'Company C',
                                'Company D',
                              ].map((company) => (
                                <label
                                  key={company}
                                  className='flex cursor-pointer items-center space-x-2 rounded-md px-2 py-1 hover:bg-gray-100'
                                >
                                  <Checkbox
                                    checked={field.value?.includes(company)}
                                    onCheckedChange={(checked) => {
                                      const updated = checked
                                        ? [...(field.value || []), company]
                                        : field.value?.filter(
                                            (v: string) => v !== company
                                          )
                                      field.onChange(updated)
                                    }}
                                  />
                                  <span className='text-sm'>{company}</span>
                                </label>
                              ))}
                            </div>
                          </PopoverContent>
                        </Popover>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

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
                        <Input placeholder='Enter contact person name' {...field} />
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
                  name='phone'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Phone Number <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input type='tel' maxLength={20} placeholder='Enter phone number' {...field} />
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
                        <Input type='email' placeholder='Enter email address' {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Reseller Logo */}
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='logo'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Reseller Logo <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type='file'
                          accept='image/png, image/jpeg'
                          onChange={(e) => field.onChange(e.target.files)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Passwords (only for Add) */}
              {!resellerId && (
                <>
                  <div className='col-span-12 sm:col-span-4'>
                    <FormField
                      control={form.control}
                      name='password'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Password <span className='text-red-500'>*</span>
                          </FormLabel>
                          <FormControl>
                            <Input type='password' placeholder='Enter password' {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className='col-span-12 sm:col-span-4'>
                    <FormField
                      control={form.control}
                      name='confirmPassword'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Confirm Password <span className='text-red-500'>*</span>
                          </FormLabel>
                          <FormControl>
                            <Input type='password' placeholder='Confirm password' {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </>
              )}

              {/* Submit Buttons */}
              <div className='col-span-12 mt-4 flex justify-end gap-3'>
                <Button
                  type='reset'
                  variant='outline'
                  onClick={() => form.reset()}
                >
                  Cancel
                </Button>
                <Button type='submit' disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Submitting...'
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
