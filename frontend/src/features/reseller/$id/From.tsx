import React, { useEffect, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from '@tanstack/react-router'
import { AlertCircle, Eye, EyeOff, Trash2, Upload } from 'lucide-react'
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

import { Main } from '@/components/layout/main'
import {
  useCreateReseller,
  useUpdateReseller,
  useReseller,
} from '../hooks/useReseller'
import userPlaceholder from '@/assets/user.png';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { getCitiesByState, getCountries, getStatesByCountry } from '../api/resellerApi'
import { PhoneInputField } from '@/features/contacts/ClientDetail/form-fields/ContactFormFields'



// ==========================
// Skeleton Loader
// ==========================
export function AddResellerSkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="grid grid-cols-12 gap-6 p-6">
        {[...Array(9)].map((_, i) => (
          <div key={i} className="col-span-12 sm:col-span-4 flex flex-col gap-2">
            {/* Label Skeleton */}
            <div className="h-5 w-24 bg-gray-300 rounded animate-pulse"></div>
            {/* Input Skeleton */}
            <div className="h-10 w-full bg-gray-200 rounded-md animate-pulse"></div>
          </div>
        ))}

        {/* Buttons Skeleton */}
        <div className="col-span-12 mt-6 flex justify-end gap-4">
          <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
          <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
        </div>
      </CardContent>
    </Card>

  )
}

// ==========================
// Validation Schema
// ==========================
const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*])/
const nameRegex = /^[A-Za-z\s]+$/
const phoneRegex = /^[0-9]+$/

export const resellerSchema = z
  .object({
    name: z
      .string()
      .nonempty('Reseller name is required')
      .min(3, 'Reseller name must be at least 3 characters')
      .max(50, 'Reseller name must be at most 50 characters')
      .refine((val) => nameRegex.test(val), {
        message: 'Reseller name must contain only letters',
      }),
    contact_person: z
      .string()
      .nonempty('Contact person is required')
      .min(3, 'Contact person must be at least 3 characters')
      .max(50, 'Contact person must be at most 50 characters')
      .refine((val) => nameRegex.test(val), {
        message: 'Contact person name must contain only letters',
      }),
    phone_number: z
      .string()
      .nonempty('Phone number is required')
      .transform((val) => val.replace(/\D/g, ''))
      .refine((val) => phoneRegex.test(val), {
        message: 'Phone number must contain only digits',
      })
      .refine((val) => val.length >= 7 && val.length <= 15, {
        message: 'Phone number must be between 7 and 15 digits',
      }),
    email: z
      .string()
      .nonempty('Email is required')
      .email('Invalid email address'),
    business_name: z
      .string()
      .nonempty('Business name is required')
      .min(3, 'Business name must be at least 3 characters')
      .max(50, 'Business name must be at most 50 characters')
      .refine((val) => nameRegex.test(val), {
        message: 'Business name must contain only letters',
      }),
    business_niche: z
      .string()
      .nonempty('Business niche is required')
      .min(3, 'Business niche must be at least 3 characters')
      .max(50, 'Business niche must be at most 50 characters'),
    business_phone: z
    .string()
    .nonempty('Business phone is required')
    .transform((val) => val.replace(/\D/g, ''))
    .refine((val) => phoneRegex.test(val), {
      message: 'Business phone must contain only digits',
    })
    .refine((val) => val.length >= 7 && val.length <= 15, {
      message: 'Business phone must be between 7 and 15 digits',
    }),
    address: z.string().nonempty('Address is required').min(3, 'Address must be at least 3 characters'),
    city_id: z
    .string()
    .nonempty('City is required'),
    state_id: z
    .string()
    .nonempty('State is required'),
    country_id: z
      .string()
      .nonempty('Country is required'),
    zip: z
    .string()
    .min(5, 'ZIP code must be at least 5 characters')
    .max(10, 'ZIP code must not exceed 10 characters')
    .nonempty('ZIP code is required'),
    password: z
    .string()
    .max(50, "Password cannot exceed 50 characters")
    .optional()
    .refine(
      (val) => !val || passwordRegex.test(val),
      'Password must contain at least one uppercase letter and one special character'
    ),
    confirmPassword: z.string().optional(),
    reseller_logo: z
    .any()
    .optional()
    .refine(
      (file) => {
        if (!file || typeof file === "string") return true;

        const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/gif"];
        return allowedTypes.includes(file.type);
      },
      { message: "Logo must be a PNG, JPG, or GIF file" }
    )
    .refine(
      (file) => {
        if (!file || typeof file === "string") return true;
        return file.size <= 2 * 1024 * 1024; // 2MB
      },
      { message: "Logo size must not exceed 2MB" }
    ),
      favicon: z.any()
      .optional()
      .refine(
        (file) => {
          if (!file || typeof file === "string") return true; // allow URL
        const allowedTypes = [
          "image/png",
          "image/jpeg",
          "image/jpg",
          "image/x-icon",
          "image/vnd.microsoft.icon"
        ];
          return allowedTypes.includes(file.type);
        },
        { message: "Favicon must be a PNG or ICO file" }
      )
      .refine(
        (file) => {
          if (!file || typeof file === "string") return true;
          return file.size <= 512 * 1024; // 512KB max
        },
        { message: "Favicon size must not exceed 512KB" }
      ),
  })
  .refine((data) => !data.password || data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
type ResellerFormValues = z.infer<typeof resellerSchema>

export const allowLettersOnly = (value: string | undefined) => (e: React.KeyboardEvent<HTMLInputElement>) => {
  const isLetter = /^[A-Za-z0-9]$/.test(e.key);
  const isSpace = e.key === " ";
  const isControlKey = ["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight"].includes(e.key);
  if ((value?.length ?? 0) === 0 && isSpace) {
    e.preventDefault();
    return;
  }
  if (isControlKey) return;
  if (!isLetter && !isSpace) {
    e.preventDefault();
  }
};
export const preventLeadingSpace = (value?: string) => (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
  if ((value?.length ?? 0) === 0 && e.key === " ") {
    e.preventDefault();
  }
};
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
      name: '',
      contact_person: '',
      phone_number: '',
      email: '',
      password: '',
      confirmPassword: '',
      reseller_logo: null,
      favicon: null,
      business_name: '',
      business_niche: '',
      business_phone: '',
      address: '',
      city_id: '',
      state_id: '',
      country_id: '',
      zip: '',
    },
  })
  const createMutation = useCreateReseller()
  const updateMutation = useUpdateReseller()
  const [countries, setCountries] = useState<{ label: string; value: string }[]>([])
  const [states, setStates] = useState<{ label: string; value: string }[]>([])
  const [cities, setCities] = useState<{ label: string; value: string }[]>([])
  
  const { data: resellerData, isLoading: isFetching } = useReseller(resellerId || 0)

  const [initialStateId, setInitialStateId] = useState<string | null>(null)
  const [initialCityId, setInitialCityId] = useState<string | null>(null)
  const countryValue = form.watch('country_id')
  const stateValue = form.watch('state_id')
  const [initialLoadDone, setInitialLoadDone] = useState(false)
    // Country
  const [countrySearch, setCountrySearch] = React.useState("");
  const countrySearchRef = React.useRef<HTMLInputElement>(null);

  // State
  const [stateSearch, setStateSearch] = React.useState("");
  const stateSearchRef = React.useRef<HTMLInputElement>(null);

  // City
  const [citySearch, setCitySearch] = React.useState("");
  const citySearchRef = React.useRef<HTMLInputElement>(null);
  useEffect(() => {
    (async () => {
      const data = await getCountries()
      setCountries(data.map((c: any) => ({ label: c.label, value: String(c.value) })))
    })()
  }, [])

  useEffect(() => {
    const loadFormData = async () => {
      if (!resellerId || !resellerData) return

      try {
        const countries = await getCountries()
        setCountries(countries.map((c: any) => ({ label: c.label, value: String(c.value) })))

        let statesData: any[] = []
        if (resellerData.country_id) {
          statesData = await getStatesByCountry(resellerData.country_id)
          setStates(statesData.map((s: any) => ({ label: s.label, value: String(s.value) })))
        }

        let citiesData: any[] = []
        if (resellerData.state_id) {
          citiesData = await getCitiesByState(resellerData.state_id)
          setCities(citiesData.map((c: any) => ({ label: c.label, value: String(c.value) })))
        }

        form.reset({
          name: resellerData.name || '',
          contact_person: resellerData.contact_person || '',
          phone_number: resellerData.phone_number || '',
          email: resellerData.email || '',
          reseller_logo: resellerData.reseller_logo || null,
           favicon: resellerData.favicon || null,
          business_name: resellerData.business_name || '',
          business_niche: resellerData.business_niche || '',
          business_phone: resellerData.business_phone || '',
          address: resellerData.address || '',
          zip: resellerData.zip || '',
          country_id: resellerData.country_id?.toString() ?? '',
          state_id: '',
          city_id: '',
        })

        setInitialStateId(resellerData.state_id?.toString() ?? null)
        setInitialCityId(resellerData.city_id?.toString() ?? null)

        setInitialLoadDone(true)
      } catch (error) {
        console.error(error)
      }
    }

    loadFormData()
  }, [resellerId, resellerData, form])

  useEffect(() => {
    if (!resellerId && !initialLoadDone) {
      setInitialLoadDone(true)
    }
  }, [resellerId, initialLoadDone])

  useEffect(() => {
    if (!initialLoadDone) return
    if (!countryValue) {
      setStates([])
      setCities([])
      form.setValue('state_id', '')
      form.setValue('city_id', '')
      return
    }

    (async () => {
      const statesData = await getStatesByCountry(Number(countryValue))
      const mappedStates = statesData.map((s: any) => ({ label: s.label, value: String(s.value) }))
      setStates(mappedStates)
      setCities([])

      if (!initialStateId) {
        form.setValue('state_id', '')
        form.setValue('city_id', '')
      }
    })()
  }, [countryValue, initialLoadDone])

  useEffect(() => {
    if (!initialLoadDone) return
    if (!stateValue) {
      setCities([])
      form.setValue('city_id', '')
      return
    }

    (async () => {
      const citiesData = await getCitiesByState(Number(stateValue))
      const mappedCities = citiesData.map((c: any) => ({ label: c.label, value: String(c.value) }))
      setCities(mappedCities)

      if (!initialCityId) {
        form.setValue('city_id', '')
      }
    })()
  }, [stateValue, initialLoadDone])

  useEffect(() => {
    if (states.length && initialStateId) {
      const validState = states.find((s) => s.value === initialStateId)
      if (validState) form.setValue('state_id', initialStateId)
    }
  }, [states, initialStateId, form])

  useEffect(() => {
    if (cities.length && initialCityId) {
      const validCity = cities.find((c) => c.value === initialCityId)
      if (validCity) form.setValue('city_id', initialCityId)
    }
  }, [cities, initialCityId, form])

  const onSubmit = async (data: ResellerFormValues) => {
    const formData = new FormData()
    formData.append('name', data.name)
    formData.append('contact_person', data.contact_person)
    formData.append('phone_number', data.phone_number)
    formData.append('email', data.email)
    formData.append('business_name', data.business_name)
    formData.append('business_niche', data.business_niche)
    formData.append('business_phone', data.business_phone)
    formData.append('address', data.address)
    formData.append('zip', data.zip)
    formData.append('country_id', data.country_id)
    formData.append('state_id', data.state_id)
    formData.append('city_id', data.city_id)
    if (data.password) {
      formData.append('password', data.password)
      formData.append('password_confirmation', data.confirmPassword || '')
    }
    if (data.reseller_logo instanceof File) {
      formData.append('reseller_logo', data.reseller_logo)
    }
     if (data.favicon instanceof File) {
      formData.append('favicon', data.favicon)
    }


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
      const response = error?.response?.data
      const apiErrors = response?.errors
      if (apiErrors && typeof apiErrors === 'object') {
        const messages = Object.values(apiErrors)
          .flat()
          .map((msg) => String(msg))
          .join('\n')
        toast.error(messages, { duration: 5000 })

        Object.entries(apiErrors).forEach(([field, messages]) => {
          form.setError(field as keyof ResellerFormValues, {
            type: 'manual',
            message: Array.isArray(messages) ? messages[0] : String(messages),
          })
        })
        return
      }
      toast.error(response?.message || 'Operation failed.', { duration: 3000 })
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
        {(resellerId && isFetching) || !initialLoadDone ? (
          <AddResellerSkeleton />
        ) : (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className='grid grid-cols-12 gap-6'
            >
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="reseller_logo"
                  render={({ field,formState }) => {
                    const [filePreview, setFilePreview] = React.useState<string | null>(null);
                    const isFile = field.value instanceof File;
                    const fieldError = formState.errors[field.name]
                    // Generate preview for uploaded file and cleanup object URL
                    React.useEffect(() => {
                      if (isFile) {
                        const url = URL.createObjectURL(field.value);
                        setFilePreview(url);

                        return () => URL.revokeObjectURL(url); // cleanup
                      } else {
                        setFilePreview(null);
                      }
                    }, [field.value, isFile]);

                    // Final image source: uploaded file > existing URL > placeholder
                    const imageSrc = filePreview || field.value || userPlaceholder;

                    return (
                      <div>
                      <FormItem className="flex items-center gap-4">
                        {/* Image Preview */}
                        <div className="w-12 h-12 rounded-full overflow-hidden border flex items-center justify-center flex-shrink-0">
                          <img src={imageSrc} alt="Reseller Logo" className="object-cover w-full h-full" />
                        </div>

                        <div className="flex flex-col w-full">
                          <FormLabel className="text-sm font-medium text-gray-800">
                            Reseller Logo
                          </FormLabel>

                          {/* Upload + Remove */}
                          <div className="flex items-center gap-2 mt-1 w-full">
                            {/* Upload Button */}
                            <label className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-md cursor-pointer hover:bg-gray-50 transition text-sm w-full justify-start bg-[#F1F1F1]">
                              <Upload className="h-4 w-4" />
                              Upload
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => field.onChange(e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>

                            {/* Remove Button */}
                            {field.value && (
                              <button
                                type="button"
                                onClick={() => field.onChange(null)}
                                className="p-2 border rounded-md hover:bg-red-50 text-red-600 transition"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            We support PNG, JPG, GIF under 2MB.
                          </p>
                        </div>
                      </FormItem>
                        {fieldError && (
                          <div className="flex items-center gap-1 text-red-500 mt-1">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            <FormMessage className="text-xs"/>
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
              </div>


                   <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="favicon"
                  render={({ field,formState }) => {
                    const [filePreview, setFilePreview] = React.useState<string | null>(null);
                    const isFile = field.value instanceof File;
                    const fieldError = formState.errors[field.name]
                    // Generate preview for uploaded file and cleanup object URL
                    React.useEffect(() => {
                      if (isFile) {
                        const url = URL.createObjectURL(field.value);
                        setFilePreview(url);

                        return () => URL.revokeObjectURL(url); // cleanup
                      } else {
                        setFilePreview(null);
                      }
                    }, [field.value, isFile]);

                    // Final image source: uploaded file > existing URL > placeholder
                    const imageSrc = filePreview || field.value || userPlaceholder;

                    return (
                      <div>
                      <FormItem className="flex items-center gap-4">
                        {/* Image Preview */}
                        <div className="w-12 h-12 rounded-full overflow-hidden border flex items-center justify-center flex-shrink-0">
                          <img src={imageSrc} alt="Reseller Logo" className="object-cover w-full h-full" />
                        </div>

                        <div className="flex flex-col w-full">
                          <FormLabel className="text-sm font-medium text-gray-800">
                            Reseller Favicon
                          </FormLabel>

                          {/* Upload + Remove */}
                          <div className="flex items-center gap-2 mt-1 w-full">
                            {/* Upload Button */}
                            <label className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-md cursor-pointer hover:bg-gray-50 transition text-sm w-full justify-start bg-[#F1F1F1]">
                              <Upload className="h-4 w-4" />
                              Upload
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => field.onChange(e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>

                            {/* Remove Button */}
                            {field.value && (
                              <button
                                type="button"
                                onClick={() => field.onChange(null)}
                                className="p-2 border rounded-md hover:bg-red-50 text-red-600 transition"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            We support PNG, JPG under 512KB.
                          </p>
                        </div>
                      </FormItem>
                        {fieldError && (
                          <div className="flex items-center gap-1 text-red-500 mt-1">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            <FormMessage className="text-xs"/>
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
              </div>
              {/* Reseller Name */}
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='name'
                  render={({ field, formState }) => {
                    const fieldError = formState.errors['name'];
                    return(
                    <FormItem>
                      <FormLabel className="gap-1">
                        Reseller Name <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder='Enter Reseller Name' {...field} onKeyDown={allowLettersOnly(field.value)}/>
                      </FormControl>
                      {fieldError && (
                        <div className="flex items-center gap-1 text-red-500">
                          <AlertCircle className="h-4 w-4 flex-shrink-0" />
                          <FormMessage className="text-xs"/>
                        </div>
                      )}
                    </FormItem>
                  )}}
                />
              </div>

              {/* Contact Person */}
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='contact_person'
                  render={({ field, formState }) => {
                    const fieldError = formState.errors['contact_person'];
                    return(
                    <FormItem>
                      <FormLabel className="gap-1">
                        Contact Person <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder='Enter Contact Person' {...field} onKeyDown={allowLettersOnly(field.value)}/>
                      </FormControl>
                      {fieldError && (
                        <div className="flex items-center gap-1 text-red-500">
                          <AlertCircle className="h-4 w-4 flex-shrink-0" />
                          <FormMessage className="text-xs"/>
                        </div>
                      )}
                    </FormItem>
                  )}}
                />
              </div>

              {/* Phone Number */}
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='phone_number'
                  render={({ field, formState }) => {
                    const fieldError = formState.errors['phone_number'];
                    return(
                    <FormItem>
                      <FormControl>
                        <PhoneInputField
                          {...(field as any)}
                          control={form.control as any}
                          label={
                            <span className="gap-1">
                              Phone Number{' '}
                              <span className='text-red-500'>*</span>
                            </span>
                          }
                          placeholder='Enter Contact Number'
                        />
                      </FormControl>
                      {fieldError && (
                        <div className="flex items-center gap-1 text-red-500">
                          <AlertCircle className="h-4 w-4 flex-shrink-0" />
                          <FormMessage className="text-xs"/>
                        </div>
                      )}
                    </FormItem>
                  )}}
                />
              </div>

              {/* Email */}
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='email'
                  render={({ field, formState }) => {
                    const fieldError = formState.errors['email'];
                    return(
                    <FormItem>
                      <FormLabel className="gap-1">
                        Email <span className='text-red-500'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type='email'
                          placeholder='Enter Email Address'
                          {...field}
                          disabled={!!resellerId}
                          className="disabled:bg-gray-300 disabled:text-black disabled:cursor-not-allowed"
                          onKeyDown={preventLeadingSpace(field.value)}                        />
                      </FormControl>
                      {fieldError && (
                        <div className="flex items-center gap-1 text-red-500">
                          <AlertCircle className="h-4 w-4 flex-shrink-0" />
                          <FormMessage className="text-xs"/>
                        </div>
                      )}
                    </FormItem>
                  )}}
                />
              </div>
              {/* Password Fields */}
              {!resellerId && (
                <>
                  <div className='col-span-12 sm:col-span-4'>
                    <FormField
                      control={form.control}
                      name='password'
                      render={({ field, formState }) => {
                        const fieldError = formState.errors[field.name]
                        const [showPassword, setShowPassword] =
                          React.useState(false)
                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              Password <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <div className='relative'>
                                <Input
                                  type={showPassword ? 'text' : 'password'}
                                  placeholder='Enter Password'
                                  {...field}
                                  onKeyDown={preventLeadingSpace(field.value)}
                                  className="pr-10"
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
                            {fieldError && (
                                <div className="flex items-center gap-1 text-red-500">
                                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                  <FormMessage className="text-xs"/>
                                </div>
                              )}
                          </FormItem>
                        )
                      }}
                    />
                  </div>

                  <div className='col-span-12 sm:col-span-4'>
                    <FormField
                      control={form.control}
                      name='confirmPassword'
                      render={({ field, formState }) => {
                        const fieldError = formState.errors[field.name]
                        const [showConfirmPassword, setShowConfirmPassword] =
                          React.useState(false)
                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              Confirm Password{' '}
                              <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <div className='relative'>
                                <Input
                                  type={
                                    showConfirmPassword ? 'text' : 'password'
                                  }
                                  placeholder='Confirm Password'
                                  {...field}
                                  onKeyDown={preventLeadingSpace(field.value)}
                                  className="pr-10"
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
                            {fieldError && (
                                <div className="flex items-center gap-1 text-red-500">
                                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                  <FormMessage className="text-xs"/>
                                </div>
                              )}
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                </>
              )}


              <div className='col-span-12'>
                <h3 className='font-bold mb-3'>Business Details</h3>
              <Separator/>
                          
              </div>
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='business_name'
                  render={({ field, formState }) => {
                    const fieldError = formState.errors[field.name]
                    return (
                      <FormItem>
                        <FormLabel className="gap-1">Business Name <span className='text-red-500'>*</span></FormLabel>
                        <FormControl>
                          <Input placeholder='Enter Business Name' {...field} onKeyDown={allowLettersOnly(field.value)}/>
                        </FormControl>
                      {fieldError && (
                        <div className="flex items-center gap-1 text-red-500">
                          <AlertCircle className="h-4 w-4 flex-shrink-0" />
                          <FormMessage className="text-xs"/>
                        </div>
                      )}
                    </FormItem>
                  )}}
                />
              </div>
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='business_niche'
                  render={({ field, formState }) => {
                    const fieldError = formState.errors[field.name]
                    return (
                      <FormItem>
                        <FormLabel className="gap-1">Business Niche <span className='text-red-500'>*</span></FormLabel>
                        <FormControl>
                          <Input placeholder='Enter Business Niche' {...field} onKeyDown={allowLettersOnly(field.value)}/>
                        </FormControl>
                      {fieldError && (
                        <div className="flex items-center gap-1 text-red-500">
                          <AlertCircle className="h-4 w-4 flex-shrink-0" />
                          <FormMessage className="text-xs"/>
                        </div>
                      )}
                    </FormItem>
                  )}}
                />
              </div>
                <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='business_phone'
                  render={({ field, formState }) => {
                    const fieldError = formState.errors[field.name]
                    return (
                      <FormItem>
                        <FormControl>
                          <PhoneInputField
                            {...(field as any)}
                            control={form.control as any}
                          label={
                            <span className="gap-1">
                              Business Phone <span className='text-red-500'>*</span>
                            </span>
                          }
                          placeholder='Enter Business Phone'
                        />
                      </FormControl>
                       {fieldError && (
                        <div className="flex items-center gap-1 text-red-500">
                          <AlertCircle className="h-4 w-4 flex-shrink-0" />
                          <FormMessage className="text-xs"/>
                        </div>
                      )}
                    </FormItem>
                  )}}
                />
              </div>
              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='address'
                  render={({ field, formState }) => {
                    const fieldError = formState.errors[field.name]
                    return (
                      <FormItem>
                        <FormLabel className="gap-1">Address <span className='text-red-500'>*</span></FormLabel>
                        <FormControl>
                          <Input placeholder='Enter Address' {...field} onKeyDown={preventLeadingSpace(field.value)}/>
                        </FormControl>
                       {fieldError && (
                        <div className="flex items-center gap-1 text-red-500">
                          <AlertCircle className="h-4 w-4 flex-shrink-0" />
                          <FormMessage className="text-xs"/>
                        </div>
                      )}
                    </FormItem>
                  )}}
                />
              </div>
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="country_id"
                  render={({ field, formState }) => {
                    const fieldError = formState.errors[field.name]
                    // Filtered countries based on search term
                    const filteredCountries = React.useMemo(() => {
                      if (!countrySearch) return countries;
                      return countries.filter((c) =>
                        c.label.toLowerCase().includes(countrySearch.toLowerCase())
                      );
                    }, [countrySearch, countries]);

                    return (
                      <FormItem>
                        <FormLabel className="gap-1">
                          Country <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Select value={field.value || ""} onValueChange={(value) => {
                              field.onChange(value);
                              setCountrySearch("");
                            }} 
                            onOpenChange={(open) => {
                              if (open) {
                                setTimeout(() => {
                                  countrySearchRef.current?.focus();
                                }, 50);
                              } else {
                                setCountrySearch("");
                              }
                            }}>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select Country" />
                            </SelectTrigger>

                            <SelectContent className="max-h-80 overflow-y-auto">
                              {/* Sticky Search Input */}
                              {countries?.length > 0 && (
                                <div className="sticky top-[-5px] z-10 bg-white px-2 pt-1 pb-2 border-b">
                                  <input
                                    ref={countrySearchRef}
                                    type="text"
                                    placeholder="Search Country..."
                                    className="w-full px-2 py-1 border rounded"
                                    value={countrySearch}
                                    onChange={(e) => setCountrySearch(e.target.value)}
                                  />
                                </div>
                              )}

                              {/* Render filtered countries */}
                              {filteredCountries.length > 0
                                ? filteredCountries.map((c) => (
                                    <SelectItem key={c.value} value={c.value}>
                                      {c.label}
                                    </SelectItem>
                                  ))
                                : (
                                  <SelectItem value="na" disabled>No countries available</SelectItem>
                                )}
                            </SelectContent>
                          </Select>
                        </FormControl>
                         {fieldError && (
                            <div className="flex items-center gap-1 text-red-500">
                              <AlertCircle className="h-4 w-4 flex-shrink-0" />
                              <FormMessage className="text-xs"/>
                            </div>
                          )}
                      </FormItem>
                    );
                  }}
                />
              </div>
              {/* State Select */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="state_id"
                  render={({ field, formState }) => {
                    const fieldError = formState.errors[field.name]
                    const filteredStates = React.useMemo(() => {
                      if (!stateSearch) return states;
                      return states.filter((s) =>
                        s.label.toLowerCase().includes(stateSearch.toLowerCase())
                      );
                    }, [stateSearch, states]);
                    return (
                      <FormItem>
                        <FormLabel className="gap-1">
                          State <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Select value={field.value || ""} onValueChange={(value) => {
                            field.onChange(value);
                            setStateSearch("");
                          }} 
                          onOpenChange={(open) => {
                              if (open) {
                                setTimeout(() => {
                                  stateSearchRef.current?.focus();
                                }, 50);
                              } else {
                                setStateSearch("");
                              }
                            }}>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select State" />
                            </SelectTrigger>

                            <SelectContent className="max-h-80 overflow-y-auto">
                              {/* Sticky search input */}
                              {states.length > 0 && (
                                <div className="sticky top-[-5px] z-10 bg-white px-2 pt-1 pb-2 border-b">
                                  <input
                                    ref={stateSearchRef}
                                    type="text"
                                    placeholder="Search State..."
                                    className="w-full px-2 py-1 border rounded"
                                    value={stateSearch}
                                    onChange={(e) => setStateSearch(e.target.value)}
                                  />
                                </div>
                              )}

                              {/* Render filtered states */}
                              {filteredStates.length > 0
                                ? filteredStates.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                      {s.label}
                                    </SelectItem>
                                  ))
                                : (
                                    <SelectItem value="na" disabled>No states available</SelectItem>
                                  )}
                            </SelectContent>
                          </Select>
                        </FormControl>
                         {fieldError && (
                            <div className="flex items-center gap-1 text-red-500">
                              <AlertCircle className="h-4 w-4 flex-shrink-0" />
                              <FormMessage className="text-xs"/>
                            </div>
                          )}
                      </FormItem>
                    );
                  }}
                />
              </div>

              {/* City Select */}
              <div className="col-span-12 sm:col-span-4">
                <FormField
                  control={form.control}
                  name="city_id"
                  render={({ field, formState }) => {
                    const fieldError = formState.errors[field.name]
                    const filteredCities = React.useMemo(() => {
                      if (!citySearch) return cities;
                      return cities.filter((c) =>
                        c.label.toLowerCase().includes(citySearch.toLowerCase())
                      );
                    }, [citySearch, cities]);
                    return (
                      <FormItem>
                        <FormLabel className="gap-1">
                          City <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Select value={field.value || ""} onValueChange={(value) => {
                            field.onChange(value);
                            setCitySearch("");
                          }} 
                           onOpenChange={(open) => {
                              if (open) {
                                setTimeout(() => {
                                  citySearchRef.current?.focus();
                                }, 50);
                              } else {
                                setCitySearch("");
                              }
                            }}>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select City" />
                            </SelectTrigger>

                            <SelectContent className="max-h-80 overflow-y-auto">
                              {/* Sticky search input */}
                              {cities.length > 0 && (
                                <div className="sticky top-[-5px] z-10 bg-white px-2 pt-1 pb-2 border-b">
                                  <input
                                    ref={citySearchRef}
                                    type="text"
                                    placeholder="Search city..."
                                    className="w-full px-2 py-1 border rounded"
                                    value={citySearch}
                                    onChange={(e) => setCitySearch(e.target.value)}
                                  />
                                </div>
                              )}

                              {/* Render filtered cities */}
                              {filteredCities.length > 0
                                ? filteredCities.map((c) => (
                                    <SelectItem key={c.value} value={c.value}>
                                      {c.label}
                                    </SelectItem>
                                  ))
                                : (
                                    <SelectItem value="na" disabled>No cities available</SelectItem>
                                  )}
                            </SelectContent>
                          </Select>
                        </FormControl>
                         {fieldError && (
                          <div className="flex items-center gap-1 text-red-500">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            <FormMessage className="text-xs"/>
                          </div>
                        )}
                      </FormItem>
                    );
                  }}
                />
              </div>

              <div className='col-span-12 sm:col-span-4'>
                <FormField
                  control={form.control}
                  name='zip'
                  render={({ field, formState }) => {
                    const fieldError = formState.errors[field.name];
                    return (
                      <FormItem>
                        <FormLabel className="gap-1">Zip Code<span className='text-red-500'>*</span></FormLabel>
                        <FormControl>
                          <Input placeholder='Enter Zip Code' {...field} onKeyDown={preventLeadingSpace(field.value)}/>
                        </FormControl>
                      {fieldError && (
                        <div className="flex items-center gap-1 text-red-500">
                          <AlertCircle className="h-4 w-4 flex-shrink-0" />
                          <FormMessage className="text-xs"/>
                        </div>
                      )}
                    </FormItem>
                  )}}
                />
              </div>

              {/* Buttons */}
              <div className='col-span-12 mt-4 flex justify-end gap-3'>
                <Button
                  type='reset'
                  variant='outline'
                  onClick={() => navigate({ to: `/${identifier}/reseller` })}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? resellerId
                      ? "Updating..."
                      : "Submitting..."
                    : resellerId
                    ? "Update"
                    : "Submit"}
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
