import React, { useEffect, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Eye, EyeOff, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { TFunction } from 'i18next'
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
import { useEmployeeFormValidator } from '@/features/employees/add/validators'
import { getUserLocation } from '@/api/Employee'
import { useRef } from 'react'
import { PhoneInputField } from '@/features/contacts/ClientDetail/form-fields/ContactFormFields'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { countryPhoneRules } from "@/features/employees/add/phoneRules"
import {

  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"


// ==========================
// Skeleton Loader
// ==========================
export function AddResellerSkeleton() {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="grid grid-cols-12 gap-6 p-6">
        {[...Array(12)].map((_, i) => (
          <div key={i} className="col-span-12 sm:col-span-6 lg:col-span-4 2xl:col-span-3 flex flex-col gap-2">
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

export const createResellerSchema = (t: TFunction, isEdit: boolean) =>
  z
    .object({
      name: z
        .string()
        .nonempty(t("reseller.form.validation.name_required", { defaultValue: "Reseller name is required" }))
        .min(3, t("reseller.form.validation.name_min", { defaultValue: "Reseller name must be at least 3 characters" }))
        .max(50, t("reseller.form.validation.name_max", { defaultValue: "Reseller name must be at most 50 characters" }))
        .refine((val) => nameRegex.test(val), {
          message: t("reseller.form.validation.name_letters", { defaultValue: "Reseller name must contain only letters" }),
        }),
      contact_person: z
        .string()
        .nonempty(t("reseller.form.validation.contact_required", { defaultValue: "Contact person is required" }))
        .min(3, t("reseller.form.validation.contact_min", { defaultValue: "Contact person must be at least 3 characters" }))
        .max(50, t("reseller.form.validation.contact_max", { defaultValue: "Contact person must be at most 50 characters" }))
        .refine((val) => nameRegex.test(val), {
          message: t("reseller.form.validation.contact_letters", { defaultValue: "Contact person name must contain only letters" }),
        }),
      phone_number: z
        .string()
        .nonempty(t("reseller.form.validation.phone_required", { defaultValue: "Phone number is required" }))
        .transform((val) => val.replace(/\D/g, ''))
        .refine((val) => phoneRegex.test(val), {
          message: t("reseller.form.validation.phone_digits", { defaultValue: "Phone number must contain only digits" }),
        })
        .refine((val) => val.length >= 7 && val.length <= 15, {
          message: t("reseller.form.validation.phone_length", { defaultValue: "Phone number must be between 7 and 15 digits" }),
        }),
      email: z
        .string()
        .nonempty(t("reseller.form.validation.email_required", { defaultValue: "Email is required" }))
        .email(t("reseller.form.validation.email_invalid", { defaultValue: "Invalid email address" })),
      business_name: z
        .string()
        .nonempty(t("reseller.form.validation.business_name_required", { defaultValue: "Business name is required" }))
        .min(3, t("reseller.form.validation.business_name_min", { defaultValue: "Business name must be at least 3 characters" }))
        .max(50, t("reseller.form.validation.business_name_max", { defaultValue: "Business name must be at most 50 characters" }))
        .refine((val) => nameRegex.test(val), {
          message: t("reseller.form.validation.business_name_letters", { defaultValue: "Business name must contain only letters" }),
        }),
      business_niche: z
        .string()
        .nonempty(t("reseller.form.validation.business_niche_required", { defaultValue: "Business niche is required" }))
        .min(3, t("reseller.form.validation.business_niche_min", { defaultValue: "Business niche must be at least 3 characters" }))
        .max(50, t("reseller.form.validation.business_niche_max", { defaultValue: "Business niche must be at most 50 characters" })),
      business_phone: z
        .string()
        .nonempty(t("reseller.form.validation.business_phone_required", { defaultValue: "Business phone is required" }))
        .transform((val) => val.replace(/\D/g, ''))
        .refine((val) => phoneRegex.test(val), {
          message: t("reseller.form.validation.business_phone_digits", { defaultValue: "Business phone must contain only digits" }),
        })
        .refine((val) => val.length >= 7 && val.length <= 15, {
          message: t("reseller.form.validation.business_phone_length", { defaultValue: "Business phone must be between 7 and 15 digits" }),
        }),
      address: z
        .string()
        .nonempty(t("reseller.form.validation.address_required", { defaultValue: "Address is required" }))
        .min(3, t("reseller.form.validation.address_min", { defaultValue: "Address must be at least 3 characters" })),
      city_id: z.string().nonempty(t("reseller.form.validation.city_required", { defaultValue: "City is required" })),
      state_id: z.string().nonempty(t("reseller.form.validation.state_required", { defaultValue: "State is required" })),
      country_id: z.string().nonempty(t("reseller.form.validation.country_required", { defaultValue: "Country is required" })),
      zip: z.string()
        .nonempty(t("reseller.form.validation.zip_required", { defaultValue: "ZIP code is required", }))
        .regex(/^\d+$/, { message: t("reseller.form.validation.zip_numeric", { defaultValue: "ZIP code must contain only numbers", }), })
        .min(5, t("reseller.form.validation.zip_min", { defaultValue: "ZIP code must be at least 5 characters", }))
        .max(10, t("reseller.form.validation.zip_max", { defaultValue: "ZIP code must not exceed 10 characters", })),
      password: z
        .string()
        .max(50, t("reseller.form.validation.password_max", { defaultValue: "Password cannot exceed 50 characters" }))
        .min(8, t("reseller.form.validation.password_min", { defaultValue: "Password must be at least 8 characters" }))
        .optional()
        .refine(
          (val) => {
            if (isEdit && (!val || val.length === 0)) return true; // Optional in edit mode
            if (!isEdit && (!val || val.length === 0)) return false; // Required in create mode
            return passwordRegex.test(val || "");
          },
          {
            message: isEdit
              ? t("reseller.form.validation.password_strength_optional", { defaultValue: "If provided, password must contain at least one uppercase letter and one special character" })
              : t("reseller.form.validation.password_strength", { defaultValue: "Password must contain at least one uppercase letter and one special character" })
          }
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
          { message: t("reseller.form.validation.logo_type", { defaultValue: "Logo must be a PNG, JPG, or GIF file" }) }
        )
        .refine(
          (file) => {
            if (!file || typeof file === "string") return true;
            return file.size <= 2 * 1024 * 1024; // 2MB
          },
          { message: t("reseller.form.validation.logo_size", { defaultValue: "Logo size must not exceed 2MB" }) }
        ),
      favicon: z
        .any()
        .optional()
        .refine(
          (file) => {
            if (!file || typeof file === "string") return true; // allow URL
            const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/x-icon", "image/vnd.microsoft.icon"];
            return allowedTypes.includes(file.type);
          },
          { message: t("reseller.form.validation.favicon_type", { defaultValue: "Favicon must be a PNG or ICO file" }) }
        )
        .refine(
          (file) => {
            if (!file || typeof file === "string") return true;
            return file.size <= 512 * 1024; // 512KB max
          },
          { message: t("reseller.form.validation.favicon_size", { defaultValue: "Favicon size must not exceed 512KB" }) }
        ),
    })
    .refine((data) => {
      if (isEdit && !data.password) return true;
      return data.password === data.confirmPassword;
    }, {
      message: t("reseller.form.validation.password_match", { defaultValue: "Passwords do not match" }),
      path: ['confirmPassword'],
    })

type ResellerFormValues = z.infer<ReturnType<typeof createResellerSchema>>

export const allowLettersOnly = (value: string | undefined) => (e: React.KeyboardEvent<HTMLInputElement>) => {
  const isLetter = /^[A-Za-z0-9./\-&,'() ]$/.test(e.key);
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
export const allowEmailCharacters =
  (value?: string) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedRegex = /^[A-Za-z0-9.@]$/;
    const isControlKey = [
      "Backspace",
      "Delete",
      "Tab",
      "ArrowLeft",
      "ArrowRight",
    ].includes(e.key);

    if (isControlKey) return;

    // Prevent space anywhere
    if (e.key === " ") {
      e.preventDefault();
      return;
    }

    // Allow only valid email characters
    if (!allowedRegex.test(e.key)) {
      e.preventDefault();
    }

    // Prevent multiple @
    if (e.key === "@" && value?.includes("@")) {
      e.preventDefault();
    }
  };
export const preventInvalidZipInput = (value?: string) => (e: React.KeyboardEvent<HTMLInputElement>) => {
  const allowedKeys = ["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight"];
  if (allowedKeys.includes(e.key)) return;
  if ((value?.length ?? 0) === 0 && e.key === " ") {
    e.preventDefault();
    return;
  }
  if (!/^\d$/.test(e.key)) {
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
  const { t, i18n } = useTranslation()

  const form = useForm<ResellerFormValues>({
    resolver: zodResolver(createResellerSchema(t, !!resellerId)),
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

  const [phoneCountryCodeMobile, setPhoneCountryCodeMobile] = useState<string>('91')
  const [phoneCountryCodeWork, setPhoneCountryCodeWork] = useState<string>('91')
  const [phoneIsoMobile, setPhoneIsoMobile] = useState<string>('in')
  const [phoneIsoWork, setPhoneIsoWork] = useState<string>('in')
  const lastCountryMobile = useRef<string | null>(null)
  const lastCountryWork = useRef<string | null>(null)

  const { errors: validatorErrors, validateForm, handleChange, clearError } = useEmployeeFormValidator(
    form ? form.getValues() : {},
    (data: Record<string, string>) => {
      Object.keys(data).forEach((key) => {
        form.setValue(key as keyof ResellerFormValues, data[key]);
      });
    },
    undefined,
    phoneCountryCodeMobile,
    phoneCountryCodeWork,
    phoneIsoMobile,
    phoneIsoWork
  )

  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const data = await getUserLocation()
        if (data?.country) {
          const detectedCountry = data.country.iso_code?.toLowerCase() || 'in'
          setPhoneIsoMobile(detectedCountry)
          setPhoneIsoWork(detectedCountry)
          if (data.country.phone_code) {
            const code = String(data.country.phone_code).replace('+', '')
            setPhoneCountryCodeMobile(code)
            setPhoneCountryCodeWork(code)
          }
        }
      } catch (error) {
        // Silently fail country detection
      }
    }
    detectUserCountry()
  }, [])
  const createMutation = useCreateReseller()
  const updateMutation = useUpdateReseller()
  const [countries, setCountries] = useState<{ label: string; value: string }[]>([])
  const [states, setStates] = useState<{ label: string; value: string }[]>([])
  const [cities, setCities] = useState<{ label: string; value: string }[]>([])

  const { data: resellerData, isLoading: isFetching } = useReseller(resellerId || 0)

  const [initialStateId, setInitialStateId] = useState<string | null>(null)
  const [initialCityId, setInitialCityId] = useState<string | null>(null)
  const [initialCountryId, setInitialCountryId] = useState<string | null>(null)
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
      const data = await getCountries(i18n.language)
      setCountries(data.map((c: any) => ({ label: c.label, value: String(c.value) })))
    })()
  }, [i18n.language])

  useEffect(() => {
    const loadFormData = async () => {
      if (!resellerId || !resellerData) return

      try {
        const countries = await getCountries(i18n.language)
        setCountries(countries.map((c: any) => ({ label: c.label, value: String(c.value) })))

        let statesData: any[] = []
        if (resellerData.country_id) {
          statesData = await getStatesByCountry(resellerData.country_id, i18n.language)
          setStates(statesData.map((s: any) => ({ label: s.label, value: String(s.value) })))
        }

        let citiesData: any[] = []
        if (resellerData.state_id) {
          citiesData = await getCitiesByState(resellerData.state_id, i18n.language)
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
        setInitialCountryId(resellerData.country_id?.toString() ?? null)

        setInitialLoadDone(true)
      } catch (error) {
        console.error(error)
      }
    }

    loadFormData()
  }, [resellerId, resellerData, form, i18n.language])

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
      const statesData = await getStatesByCountry(Number(countryValue), i18n.language)
      const mappedStates = statesData.map((s: any) => ({ label: s.label, value: String(s.value) }))
      setStates(mappedStates)

      if (initialCountryId && String(countryValue) === initialCountryId) {
        // Preserve state and city if we are on the initial country
      } else {
        setCities([])
        form.setValue('state_id', '')
        form.setValue('city_id', '')
      }
    })()
  }, [countryValue, initialLoadDone, i18n.language])

  useEffect(() => {
    if (!initialLoadDone) return
    if (!stateValue) {
      setCities([])
      form.setValue('city_id', '')
      return
    }

    (async () => {
      const citiesData = await getCitiesByState(Number(stateValue), i18n.language)
      const mappedCities = citiesData.map((c: any) => ({ label: c.label, value: String(c.value) }))
      setCities(mappedCities)

      if (!initialCityId) {
        form.setValue('city_id', '')
      }
    })()
  }, [stateValue, initialLoadDone, i18n.language])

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
    if (!validateForm()) {
      toast.error('Please fix the errors in the form.')
      return
    }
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
      toast.error(
        response?.message || t("common.operation_failed", { defaultValue: "Operation failed." }),
        { duration: 3000 }
      )
    }
  }


  const isSubmitting =
    form.formState.isSubmitting ||
    createMutation.isPending ||
    updateMutation.isPending

  return (
    <>
      <PageHeader className='border-b' showBackButton backTo={`/${identifier}/reseller`}>
        <p className='text-lg font-semibold'>
          {resellerId
            ? t("reseller.form.title_edit", { defaultValue: "Edit Reseller" })
            : t("reseller.form.title_add", { defaultValue: "Add Reseller" })}
        </p>
      </PageHeader>

      <Main className='rounded-xl bg-white px-4 py-6'>
        {(resellerId && isFetching) || !initialLoadDone ? (
          <AddResellerSkeleton />
        ) : (
          <>
            <div className='px-2 pr-4 pb-4 block sm:hidden'>
              <h1 className="text-lg md:text-lg lg:text-xl font-bold ">
                {resellerId
                  ? t("reseller.form.title_edit", { defaultValue: "Edit Reseller" })
                  : t("reseller.form.title_add", { defaultValue: "Add Reseller" })}
              </h1>
            </div>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className=''
              >
                <div className='grid grid-cols-12 gap-6 pb-5'>
                  <input
                    type="text"
                    name="fake-username"
                    autoComplete="username"
                    className="hidden"
                    tabIndex={-1}
                  />
                  <input
                    type="password"
                    name="fake-password"
                    autoComplete="new-password"
                    className="hidden"
                    tabIndex={-1}
                  />
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name="reseller_logo"
                      render={({ field }) => {
                        const [filePreview, setFilePreview] = React.useState<string | null>(null);
                        const isFile = field.value instanceof File;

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
                                <img
                                  src={imageSrc}
                                  alt={t("reseller.form.logo_alt", { defaultValue: "Reseller Logo" })}
                                  className="object-cover w-full h-full"
                                />
                              </div>

                              <div className="flex flex-col w-full">
                                <FormLabel className="text-sm font-medium text-gray-800">
                                  {t("reseller.form.logo_label", { defaultValue: "Reseller Logo" })}
                                </FormLabel>

                                {/* Upload + Remove */}
                                <div className="flex items-center gap-2 mt-1 w-full">
                                  {/* Upload Button */}
                                  <label className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-md cursor-pointer hover:bg-gray-50 transition text-sm w-full justify-start bg-[#F1F1F1]">
                                    <Upload className="h-4 w-4" />
                                    {t("common.upload", { defaultValue: "Upload" })}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => field.onChange(e.target.files?.[0])}
                                      className="hidden"
                                    />
                                  </label>

                                  {/* Remove Button */}
                                  {field.value && (
                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <button
                                            type="button"
                                            onClick={() => field.onChange(null)}
                                            className="p-2 border rounded-md hover:bg-red-50 text-red-600 transition"
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>Remove</p>
                                        </TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>
                                  )}
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                  {t("reseller.form.logo_help", { defaultValue: "We support PNG, JPG, GIF under 2MB." })}
                                </p>
                              </div>
                            </FormItem>
                            <FormMessage />
                          </div>
                        );
                      }}
                    />
                  </div>


                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name="favicon"
                      render={({ field }) => {
                        const [filePreview, setFilePreview] = React.useState<string | null>(null);
                        const isFile = field.value instanceof File;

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
                                <img
                                  src={imageSrc}
                                  alt={t("reseller.form.favicon_alt", { defaultValue: "Reseller Favicon" })}
                                  className="object-cover w-full h-full"
                                />
                              </div>

                              <div className="flex flex-col w-full">
                                <FormLabel className="text-sm font-medium text-gray-800">
                                  {t("reseller.form.favicon_label", { defaultValue: "Reseller Favicon" })}
                                </FormLabel>

                                {/* Upload + Remove */}
                                <div className="flex items-center gap-2 mt-1 w-full">
                                  {/* Upload Button */}
                                  <label className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-md cursor-pointer hover:bg-gray-50 transition text-sm w-full justify-start bg-[#F1F1F1]">
                                    <Upload className="h-4 w-4" />
                                    {t("common.upload", { defaultValue: "Upload" })}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => field.onChange(e.target.files?.[0])}
                                      className="hidden"
                                    />
                                  </label>

                                  {/* Remove Button */}
                                  {field.value && (
                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <button
                                            type="button"
                                            onClick={() => field.onChange(null)}
                                            className="p-2 border rounded-md hover:bg-red-50 text-red-600 transition"
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>Remove</p>
                                        </TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>
                                  )}
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                  {t("reseller.form.favicon_help", { defaultValue: "We support PNG, JPG under 512KB." })}
                                </p>
                              </div>
                            </FormItem>
                            <FormMessage />
                          </div>
                        );
                      }}
                    />
                  </div>
                </div>
                <div className='grid grid-cols-12 gap-6 pb-5'>
                  {/* Reseller Name */}
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name='name'
                      render={({ field }) => {

                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {t("reseller.form.fields.name.label", { defaultValue: "Reseller Name" })} <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={t("reseller.form.fields.name.placeholder", { defaultValue: "Enter Reseller Name" })}
                                {...field}
                                onKeyDown={allowLettersOnly(field.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>

                  {/* Contact Person */}
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name='contact_person'
                      render={({ field }) => {

                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {t("reseller.form.fields.contact_person.label", { defaultValue: "Contact Person" })} <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={t("reseller.form.fields.contact_person.placeholder", { defaultValue: "Enter Contact Person" })}
                                {...field}
                                onKeyDown={allowLettersOnly(field.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>

                  {/* Phone Number */}
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name='phone_number'
                      render={({ field }) => {

                        return (
                          <FormItem>
                            <FormControl>
                              <PhoneInputField
                                {...(field as any)}
                                control={form.control as any}
                                label={
                                  <span className="gap-1">
                                    {t("reseller.form.fields.phone.label", { defaultValue: "Phone Number" })}{' '}
                                    <span className='text-red-500'>*</span>
                                  </span>
                                }
                                placeholder={t("reseller.form.fields.phone.placeholder", { defaultValue: "Enter Contact Number" })}
                                validatorError={validatorErrors.phone_number}
                                validatorKey="phone_number"
                                clearError={clearError}
                                onChangeOverride={(val) => {
                                  field.onChange(val);
                                  // handleChange('phone_number', val);
                                }}
                                onBlurOverride={(val) => {
                                  handleChange('phone_number', val, t("reseller.form.fields.phone.label", { defaultValue: "Phone Number" }))
                                }}
                                onIsoChange={(iso) => setPhoneIsoMobile(iso)}
                                onCountryCodeChange={(code) => setPhoneCountryCodeMobile(code)}
                                lastCountry={lastCountryMobile.current}
                                setLastCountry={(iso: string) => lastCountryMobile.current = iso}
                                defaultCountry={phoneIsoMobile}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>

                  {/* Email */}
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name='email'
                      render={({ field }) => {

                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {t("reseller.form.fields.email.label", { defaultValue: "Email" })} <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                type='email'
                                placeholder={t("reseller.form.fields.email.placeholder", { defaultValue: "Enter Email Address" })}
                                {...field}
                                name="company_email"
                                autoComplete="off"
                                inputMode="email"
                                disabled={!!resellerId}
                                className="disabled:bg-gray-300 disabled:text-black disabled:cursor-not-allowed"
                                //onKeyDown={preventLeadingSpace(field.value)}  
                                onKeyDown={allowEmailCharacters(field.value)}
                                onBlur={(e) => {
                                  field.onChange(e.target.value.trim().toLowerCase());
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                  {/* Password Fields */}
                  {!resellerId && (
                    <>
                      <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                        <FormField
                          control={form.control}
                          name='password'
                          render={({ field }) => {

                            const [showPassword, setShowPassword] =
                              React.useState(false)
                            return (
                              <FormItem>
                                <FormLabel className="gap-1">
                                  {t("reseller.form.fields.password.label", { defaultValue: "Password" })} <span className='text-red-500'>*</span>
                                </FormLabel>
                                <FormControl>
                                  <div className='relative'>
                                    <Input
                                      type={showPassword ? 'text' : 'password'}
                                      placeholder={t("reseller.form.fields.password.placeholder", { defaultValue: "Enter Password" })}
                                      {...field}
                                      onKeyDown={preventLeadingSpace(field.value)}
                                      className="pr-10"
                                      name="company_password"
                                      autoComplete="new-password"
                                    />
                                    <button
                                      type='button'
                                      onClick={() =>
                                        setShowPassword((prev) => !prev)
                                      }
                                      className='absolute top-1/2 right-3 -translate-y-1/2 text-gray-500 hover:text-gray-700'
                                    >
                                      {showPassword ? (
                                        <Eye className='h-5 w-5' />
                                      ) : (
                                        <EyeOff className='h-5 w-5' />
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

                      <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                        <FormField
                          control={form.control}
                          name='confirmPassword'
                          render={({ field }) => {

                            const [showConfirmPassword, setShowConfirmPassword] =
                              React.useState(false)
                            return (
                              <FormItem>
                                <FormLabel className="gap-1">
                                  {t("reseller.form.fields.confirm_password.label", { defaultValue: "Confirm Password" })}{' '}
                                  <span className='text-red-500'>*</span>
                                </FormLabel>
                                <FormControl>
                                  <div className='relative'>
                                    <Input
                                      type={
                                        showConfirmPassword ? 'text' : 'password'
                                      }
                                      placeholder={t("reseller.form.fields.confirm_password.placeholder", { defaultValue: "Confirm Password" })}
                                      {...field}
                                      onKeyDown={preventLeadingSpace(field.value)}
                                      className="pr-10"
                                      name="company_confirm_password"
                                      autoComplete="new-password"
                                    />
                                    <button
                                      type='button'
                                      onClick={() =>
                                        setShowConfirmPassword((prev) => !prev)
                                      }
                                      className='absolute top-1/2 right-3 -translate-y-1/2 text-gray-500 hover:text-gray-700'
                                    >
                                      {showConfirmPassword ? (
                                        <Eye className='h-5 w-5' />
                                      ) : (
                                        <EyeOff className='h-5 w-5' />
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
                </div>

                <div className='col-span-12 pb-5'>
                  <h3 className='font-bold mb-3'>
                    {t("reseller.form.sections.business_details", { defaultValue: "Business Details" })}
                  </h3>
                  <Separator />

                </div>
                <div className='grid grid-cols-12 gap-6'>
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name='business_name'
                      render={({ field }) => {

                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {t("reseller.form.fields.business_name.label", { defaultValue: "Business Name" })} <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={t("reseller.form.fields.business_name.placeholder", { defaultValue: "Enter Business Name" })}
                                {...field}
                                onKeyDown={allowLettersOnly(field.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name='business_niche'
                      render={({ field }) => {

                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {t("reseller.form.fields.business_niche.label", { defaultValue: "Business Niche" })} <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={t("reseller.form.fields.business_niche.placeholder", { defaultValue: "Enter Business Niche" })}
                                {...field}
                                onKeyDown={allowLettersOnly(field.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name='business_phone'
                      render={({ field }) => {

                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {t("reseller.form.fields.business_phone.label", { defaultValue: "Business Phone" })} <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <div className="flex flex-col gap-1 w-full relative">
                                <PhoneInput
                                  country={phoneIsoWork || "in"}
                                  enableSearch
                                  inputProps={{
                                    name: field.name,
                                    required: true,
                                    placeholder: t("reseller.form.fields.business_phone.placeholder", { defaultValue: "Enter Business Phone" }),
                                    autoFocus: false,
                                  }}
                                  inputClass={`flex items-center w-full h-[40px] px-3 py-2 text-sm bg-background text-foreground border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:border-input ${validatorErrors.business_phone ? "!border-red-500" : ""}`}
                                  containerClass={`w-full ${validatorErrors.business_phone ? "border-red-500 ring-1 ring-red-500 rounded-md" : ""}`}
                                  buttonClass={`border-r px-3 ${validatorErrors.business_phone ? "border-red-500" : "border-gray-300"}`}
                                  value={field.value}
                                  onChange={(phone, data: any) => {
                                    const isoCode = data?.countryCode || ""
                                    const dialCode = data?.dialCode || ""

                                    if (lastCountryWork.current && lastCountryWork.current !== isoCode) {
                                      clearError('business_phone')
                                    }
                                    lastCountryWork.current = isoCode

                                    let newPhone = phone;
                                    if (isoCode) {
                                      const rules = countryPhoneRules[isoCode.toUpperCase()];
                                      if (rules) {
                                        const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules;
                                        const dialCodeLen = dialCode ? dialCode.length : 0;
                                        if (phone.length > dialCodeLen + maxDigits) {
                                          newPhone = phone.substring(0, dialCodeLen + maxDigits);
                                        }
                                      }
                                    }

                                    if (newPhone !== phone) {
                                      field.onChange(phone)
                                      setTimeout(() => field.onChange(newPhone), 0)
                                    } else {
                                      field.onChange(newPhone)
                                    }
                                    setPhoneIsoWork(isoCode)
                                    setPhoneCountryCodeWork(dialCode)
                                  }}
                                  onBlur={() => {
                                    handleChange('business_phone', field.value, t("reseller.form.fields.business_phone.label", { defaultValue: "Business Phone" }))
                                  }}
                                />
                                {validatorErrors.business_phone && (
                                  <p className="text-destructive text-xs mt-1">
                                    {validatorErrors.business_phone}
                                  </p>
                                )}
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name='address'
                      render={({ field }) => {

                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {t("reseller.form.fields.address.label", { defaultValue: "Address" })} <span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={t("reseller.form.fields.address.placeholder", { defaultValue: "Enter Address" })}
                                {...field}
                                onKeyDown={preventLeadingSpace(field.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name="country_id"
                      render={({ field }) => {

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
                              {t("reseller.form.fields.country.label", { defaultValue: "Country" })} <span className="text-red-500">*</span>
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
                                <SelectTrigger className="w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                  <SelectValue placeholder={t("reseller.form.fields.country.placeholder", { defaultValue: "Select Country" })} />
                                </SelectTrigger>

                                <SelectContent className="max-h-80 overflow-y-auto">
                                  {/* Sticky Search Input */}
                                  {countries?.length > 0 && (
                                    <div className="sticky top-[-5px] z-10 bg-white px-2 pt-1 pb-2 border-b">
                                      <input
                                        ref={countrySearchRef}
                                        type="text"
                                        placeholder={t("reseller.form.fields.country.search", { defaultValue: "Search Country..." })}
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
                                      <SelectItem value="na" disabled>
                                        {t("reseller.form.fields.country.empty", { defaultValue: "No countries available" })}
                                      </SelectItem>
                                    )}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                  </div>
                  {/* State Select */}
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name="state_id"
                      render={({ field }) => {

                        const filteredStates = React.useMemo(() => {
                          if (!stateSearch) return states;
                          return states.filter((s) =>
                            s.label.toLowerCase().includes(stateSearch.toLowerCase())
                          );
                        }, [stateSearch, states]);
                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {t("reseller.form.fields.state.label", { defaultValue: "State" })} <span className="text-red-500">*</span>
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
                                <SelectTrigger className="w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                  <SelectValue placeholder={t("reseller.form.fields.state.placeholder", { defaultValue: "Select State" })} />
                                </SelectTrigger>

                                <SelectContent className="max-h-80 overflow-y-auto">
                                  {/* Sticky search input */}
                                  {states.length > 0 && (
                                    <div className="sticky top-[-5px] z-10 bg-white px-2 pt-1 pb-2 border-b">
                                      <input
                                        ref={stateSearchRef}
                                        type="text"
                                        placeholder={t("reseller.form.fields.state.search", { defaultValue: "Search State..." })}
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
                                      <SelectItem value="na" disabled>
                                        {t("reseller.form.fields.state.empty", { defaultValue: "No states available" })}
                                      </SelectItem>
                                    )}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                  </div>

                  {/* City Select */}
                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name="city_id"
                      render={({ field }) => {

                        const filteredCities = React.useMemo(() => {
                          if (!citySearch) return cities;
                          return cities.filter((c) =>
                            c.label.toLowerCase().includes(citySearch.toLowerCase())
                          );
                        }, [citySearch, cities]);
                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {t("reseller.form.fields.city.label", { defaultValue: "City" })} <span className="text-red-500">*</span>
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
                                <SelectTrigger className="w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                  <SelectValue placeholder={t("reseller.form.fields.city.placeholder", { defaultValue: "Select City" })} />
                                </SelectTrigger>

                                <SelectContent className="max-h-80 overflow-y-auto">
                                  {/* Sticky search input */}
                                  {cities.length > 0 && (
                                    <div className="sticky top-[-5px] z-10 bg-white px-2 pt-1 pb-2 border-b">
                                      <input
                                        ref={citySearchRef}
                                        type="text"
                                        placeholder={t("reseller.form.fields.city.search", { defaultValue: "Search city..." })}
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
                                      <SelectItem value="na" disabled>
                                        {t("reseller.form.fields.city.empty", { defaultValue: "No cities available" })}
                                      </SelectItem>
                                    )}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                  </div>

                  <div className='col-span-12 sm:col-span-6 lg:col-span-4'>
                    <FormField
                      control={form.control}
                      name='zip'
                      render={({ field }) => {

                        return (
                          <FormItem>
                            <FormLabel className="gap-1">
                              {t("reseller.form.fields.zip.label", { defaultValue: "Zip Code" })}<span className='text-red-500'>*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={t("reseller.form.fields.zip.placeholder", { defaultValue: "Enter Zip Code" })}
                                {...field}
                                onKeyDown={preventInvalidZipInput(field.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                </div>

                {/* Buttons */}
                <div className='col-span-12 mt-4 flex justify-end gap-3'>
                  <Button
                    type='reset'
                    variant='outline'
                    onClick={() => navigate({ to: `/${identifier}/reseller` })}
                  >
                    {t("common.cancel", { defaultValue: "Cancel" })}
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting
                      ? resellerId
                        ? t("common.updating", { defaultValue: "Updating..." })
                        : t("common.submitting", { defaultValue: "Submitting..." })
                      : resellerId
                        ? t("common.update", { defaultValue: "Update" })
                        : t("common.submit", { defaultValue: "Submit" })}
                  </Button>
                </div>
              </form>
            </Form>
          </>
        )}
      </Main>
    </>
  )
}
export default AddResellerForm
