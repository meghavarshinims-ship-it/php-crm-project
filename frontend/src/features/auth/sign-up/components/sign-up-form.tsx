import { HTMLAttributes, useState, useEffect, useMemo } from 'react'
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
import { PasswordInput } from '@/components/password-input'
import { AlertCircle, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { api, Category, handleApiError, useCategories } from '@/lib/api'
import PhoneInput from "react-phone-input-2"
import 'react-phone-input-2/lib/style.css'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { getUserLocation } from '@/api/Employee'
import AccountCreatedIcon from '@/assets/account-created-icon.png'
import { Card } from '@/components/ui/card'
import { SearchableSelectField } from '@/components/searchable-dropdowns/SearchableSelectField'
import { useEmployeeFormValidator } from '@/features/employees/add/validators';
import { countryPhoneRules } from '@/features/employees/add/phoneRules';
import { useRef } from 'react';

export interface SignUpFormProps extends HTMLAttributes<HTMLFormElement> {
  onLoadingChange?: (loading: boolean) => void
  onSuccessChange?: (success: boolean) => void
}

const formSchema = z
  .object({
    name: z
      .string()
      .min(1, { message: 'Please enter company name' })
      .min(2, { message: 'Company name must be at least 2 characters long' })
      .max(100, { message: 'Company name must be at most 100 characters long' })
      .regex(/^[a-zA-Z0-9\s&.\-',/()]+$/, { message: "Only letters, numbers, and symbols (& . - ' , / ( )) allowed." }),
    email: z
      .string()
      .min(1, { message: 'Please enter your email' })
      .min(2, { message: 'Email must be at least 2 characters long' })
      .max(64, { message: 'Email must be at most 64 characters long' })
      .email({ message: 'Invalid email address' }),
    phone: z.string(),
    // phone: z
    //   .string()
    //   .min(0, { message: 'Please enter your phone number' }),
    industry: z.string(),
    address: z
      .string()
      .min(5, { message: 'Address must be at least 5 characters long' })
      .max(300, { message: 'Address must be at most 300 characters long' }),
    identifier: z
      .string()
      .min(1, { message: 'Please enter identifier' })
      .min(3, { message: 'Identifier must be at least 3 characters long' })
      .regex(/^[a-z0-9-]+$/, { message: 'Identifier can only contain lowercase letters, numbers, and hyphens' }),
    password: z
      .string()
      .min(1, { message: 'Please enter your password' })
      .min(8, { message: 'Password must be at least 8 characters long' })
      .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' }),
    password_confirmation: z
      .string()
      .min(1, { message: 'Please confirm your password' }),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords don't match",
    path: ['password_confirmation'],
  })
  // .refine((data) => {
  //   const cleaned = data.phone.replace(/\D/g, '')
  //   return cleaned.length >= 7 && cleaned.length <= 15
  // }, {
  //   message: 'Please enter a valid phone number (7 to 15 digits)',
  //   path: ['phone'],
  // })
  .superRefine(async (data, ctx) => {
    // Check Company Name
    if (data.name.length >= 2) {
      try {
        const res = await api.company.checkName(data.name)
        if (!res.data.available) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: res.data.message || 'Company name has already in use',
            path: ['name'],
          })
        }
      } catch (_) {
        // ignore
      }
    }

    // Check Company Email
    if (data.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      try {
        const res = await api.company.checkEmail(data.email)
        if (!res.data.available) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: res.data.message || 'Company email has already in use',
            path: ['email'],
          })
        }
      } catch (_) {
        // ignore
      }
    }
  })

function generateSubdomain(companyName: string): string {
  if (!companyName) return ''
  return companyName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 15)
}
type FormData = z.infer<typeof formSchema>




export function SignUpForm({
  className,
  onLoadingChange,
  onSuccessChange,
  ...props
}: SignUpFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error' | null
    message: string
  }>({ type: null, message: '' })
  const [isSuccess, setIsSuccess] = useState(false)
  const [_subdomainAvailable, setSubdomainAvailable] = useState<boolean | null>(null)
  const [isSubdomainManuallyEdited, setIsSubdomainManuallyEdited] = useState(false)

  const [phoneCountryCode, setPhoneCountryCode] = useState<string>('91')
  const [defaultCountry, setDefaultCountry] = useState<string>('in')
  const [isResending, setIsResending] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)
  const [resendCountdown, setResendCountdown] = useState(45)
  const [phoneIso, setPhoneIso] = useState<string>('in');
  const lastCountry = useRef<string | null>(null);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null
    if (isSuccess && resendCountdown > 0) {
      timer = setInterval(() => {
        setResendCountdown((prev) => prev - 1)
      }, 1000)
    }
    return () => {
      if (timer) clearInterval(timer)
    }
  }, [isSuccess, resendCountdown])

  const handleResendEmail = async () => {
    const email = submittedEmail || form.getValues('email')
    if (!email) return

    try {
      setIsResending(true)
      await api.company.resendActivation(email, 'signup')
      toast.success('Activation email sent! Please check your inbox.', { duration: 3000 })
      setResendCountdown(45)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to resend email. Please try again.', { duration: 3000 })
    } finally {
      setIsResending(false)
    }
  }


  const { data: categories = [], isLoading: isLoadingCategories, isError: isErrorCategories } = useCategories();

  const sortedCategories: Category[] = useMemo(() => {
    const allCategories = [...categories];

    // Add pseudo-categories if they don't exist in the data from API
    if (!allCategories.find(c => c.name === 'General')) {
      allCategories.push({ id: 'general', name: 'General', group: 'Basic' } as unknown as Category);
    }
    if (!allCategories.find(c => c.name === 'Home Builder')) {
      allCategories.push({ id: 'homeBuilder', name: 'Home Builder', group: 'Basic' } as unknown as Category);
    }

    return allCategories.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  }, [categories]);

  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const data = await getUserLocation()
        if (data?.country) {
          const detectedCountry = data.country.iso_code?.toLowerCase() || 'in'
          setDefaultCountry(detectedCountry)
          if (data.country.phone_code) {
            setPhoneCountryCode(String(data.country.phone_code).replace('+', ''))
          }
        }
      } catch (_error) {
        setDefaultCountry('in')
        setPhoneCountryCode('91')
      }
    }
    detectUserCountry()
  }, [])


  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      industry: '',
      address: '',
      identifier: '',
      password: '',
      password_confirmation: '',

    },
  })

  const { errors: validatorErrors, validateForm, handleChange, clearError } = useEmployeeFormValidator(
    form ? form.getValues() : {},
    (data: Record<string, string>) => {
      Object.keys(data).forEach((key) => {
        form.setValue(key as keyof FormData, data[key]);
      });
    },
    undefined,
    phoneCountryCode,
    '',
    phoneIso,
    ''
  );





  const watchCompanyName = form.watch('name')
  const watchSubdomain = form.watch('identifier')

  // Re-validate / clear confirm-password errors when password changes
  const watchPassword = form.watch('password')
  useEffect(() => {
    const confirmValue = form.getValues('password_confirmation')
    if (!confirmValue) return
    // if confirm matches new password, clear the error, otherwise re-run validation to update message
    if (confirmValue === watchPassword) {
      form.clearErrors('password_confirmation')
    } else {
      form.trigger('password_confirmation')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchPassword])



  useEffect(() => {
    if (watchCompanyName && !isSubdomainManuallyEdited) {
      const generatedSubdomain = generateSubdomain(watchCompanyName)
      if (generatedSubdomain !== watchSubdomain && generatedSubdomain) {
        form.setValue('identifier', generatedSubdomain, {
          shouldValidate: true,
          shouldDirty: true
        })
        setSubdomainAvailable(null)
        if (generatedSubdomain.length >= 3) {
          checkSubdomainAvailability(generatedSubdomain)
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchCompanyName, isSubdomainManuallyEdited])

  // Try to find an available variation by appending suffixes "-1", "-2"...
  const findAvailableVariation = async (base: string, maxAttempts = 25) => {
    const cleanBase = base.replace(/-+$/g, '').substring(0, 12) // leave room for suffix
    for (let i = 1; i <= maxAttempts; i++) {
      const candidate = `${cleanBase}-${i}`.substring(0, 15)
      try {
        const res = await api.company.checkIdentifier(candidate)
        if (res.data && res.data.available === true) {
          return candidate
        }
      } catch {
        // ignore and continue
      }
    }
    return null
  }

  const checkSubdomainAvailability = async (subdomain: string) => {
    if (subdomain.length < 3) {
      setSubdomainAvailable(null)
      return
    }

    setSubdomainAvailable(null)

    try {
      const response = await api.company.checkIdentifier(subdomain)

      if (response.data && typeof response.data.available === 'boolean') {
        if (response.data.available) {
          setSubdomainAvailable(true)
        } else {
          // Try to find a nearby available variation automatically
          const suggestion = await findAvailableVariation(subdomain, 20)
          if (suggestion) {
            // set suggested identifier into form and mark as available
            form.setValue('identifier', suggestion, { shouldValidate: true, shouldDirty: true })
            setIsSubdomainManuallyEdited(true) // prevent overwrite from company name
            setSubdomainAvailable(true)
            // toast.info('Suggested Identifier Applied', {
            //   description: `"${suggestion}" is available and has been applied.`,
            //   duration: 3500,
            // })
          } else {
            setSubdomainAvailable(false)
            setSubmitStatus({
              type: 'error',
              message: `"${subdomain}" is already taken. Please try a different one.`
            })
          }
        }
      } else {
        setSubdomainAvailable(null)
        setSubmitStatus({
          type: 'error',
          message: 'Unable to verify Identifier availability. Please try again.'
        })
      }
    } catch (error: any) {
      setSubdomainAvailable(null)
      if (error.response) {
        const status = error.response.status
        switch (status) {
          case 409:
            setSubdomainAvailable(false)
            setSubmitStatus({
              type: 'error',
              message: `"${subdomain}" is already registered.`
            })
            break
          case 422:
            setSubmitStatus({
              type: 'error',
              message: 'Please check your Identifier format and try again.'
            })
            break
          case 500:
            setSubmitStatus({
              type: 'error',
              message: 'Unable to check subdomain. Please try again later.'
            })
            break
          default:
            setSubmitStatus({
              type: 'error',
              message: 'Unable to check subdomain availability. Please try again.'
            })
        }
      } else {
        setSubmitStatus({
          type: 'error',
          message: 'Please check your connection and try again.'
        })
      }
    } finally {
      // no-op
    }
  }

  useEffect(() => {
    if (watchSubdomain && watchSubdomain.length >= 3) {
      setSubdomainAvailable(null)
      const timeoutId = setTimeout(() => {
        checkSubdomainAvailability(watchSubdomain)
      }, 800)
      return () => clearTimeout(timeoutId)
    } else {
      setSubdomainAvailable(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchSubdomain])


  async function onSubmit(data: FormData) {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form.', { duration: 3000 });
      return;
    }
    setIsLoading(true)
    setSubmitStatus({ type: null, message: '' })
    try {
      // Validate registration data first
      await api.company.validateRegistration({
        name: data.name,
        email: data.email,
        phone: data.phone,
        crm_type: data.industry || "default",
        address: data.address,
        identifier: data.identifier,
        password: data.password,
        password_confirmation: data.password_confirmation,
        country_code: phoneCountryCode,
      })

      setSubdomainAvailable(null)
      setIsSubdomainManuallyEdited(false)
      setSubmittedEmail(data.email)


      setSubmitStatus({
        type: 'success',
        message: "You're almost there! Check your email and click the verification link to activate your account."
      })

      setIsSuccess(true)
      onSuccessChange?.(true)


    } catch (error: any) {
      const errorMessage = handleApiError(error)

      if (error.response) {
        const status = error.response.status
        const data = error.response.data

        switch (status) {
          case 422:
            if (data.errors) {
              let hasFieldError = false
              Object.keys(data.errors).forEach((key) => {
                const message = data.errors[key][0]
                if (key === 'subdomain') {
                  setSubmitStatus({
                    type: 'error',
                    message: message || 'Invalid subdomain.'
                  })
                  setSubdomainAvailable(null)
                  hasFieldError = true
                } else if (['name', 'email', 'phone', 'industry', 'address', 'password', 'password_confirmation'].includes(key)) {
                  form.setError(key as keyof FormData, {
                    type: 'server',
                    message: message
                  })
                  hasFieldError = true
                }
              })

              if (!hasFieldError) {
                setSubmitStatus({
                  type: 'error',
                  message: errorMessage
                })
              }
            } else {
              setSubmitStatus({
                type: 'error',
                message: errorMessage
              })
            }
            break
          case 409:
            setSubmitStatus({
              type: 'error',
              message: 'A company with this email or subdomain already exists.'
            })
            setSubdomainAvailable(false)
            break
          case 500:
            setSubmitStatus({
              type: 'error',
              message: 'Server error. Please try again later.'
            })
            break
          default:
            setSubmitStatus({
              type: 'error',
              message: errorMessage
            })
        }
      } else {
        setSubmitStatus({
          type: 'error',
          message: 'Please check your connection and try again.'
        })
      }
      onLoadingChange?.(false)
      setIsLoading(false)
    }
  }


  // Button is disabled on load (isValid is false) or while loading
  const canSubmit = !isLoading

  if (isSuccess) {
    return (
      <div className={cn('animate-in fade-in zoom-in duration-200 flex flex-col items-center justify-center py-4 sm:py-2 2xl:py-12', className)}>
        <div className="w-full max-w-xl">
          <Card className="border-none shadow-[0_8px_40px_rgba(0,0,0,0.08)] rounded-[20px] overflow-hidden bg-white px-5 sm:px-6 2xl:px-8 pt-5 pb-5">
            <div className="flex flex-col items-center text-center">
              {/* Animation/Icon Section */}
              <div className="relative mb-2">
                <img src={AccountCreatedIcon} alt="Image" className='w-full sm:w-[180px] md:w-[220px] 2xl:w-full' />
              </div>

              {/* Progress Steps */}
              <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#F9FAFB] rounded-lg sm:rounded-full px-4 py-2 mb-3 border border-[#F2F4F7]">
                <div className="flex items-center gap-2 text-[#027A48] text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className='text-[#475467] text-xs sm:text-[11px] 2xl:text-[14px]'>Step 1 · Account Created</span>
                </div>
                <div className="w-1 h-1 bg-[#D0D5DD] rounded-full hidden sm:block" />
                <div className="flex items-center gap-2 text-[#2E90FA] text-xs font-semibold">
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-[#2E90FA] bg-[#2E90FA] flex items-center justify-center">
                    <div className="w-1 h-1 bg-[#FFFFFF] rounded-full" />
                  </div>
                  <span className='text-[#475467] text-xs sm:text-[11px] 2xl:text-[14px]'>Step 2 · Email Verification</span>
                </div>
              </div>

              {/* Text Content */}
              <h2 className="text-xl sm:text-xl 2xl:text-3xl font-bold text-[#101828] mb-3">You're almost there!</h2>
              <p className="text-[#475467] text-xs sm:text-[13px] 2xl:text-[14px] leading-relaxed mb-4">
                Check your email and click the verification link to activate your account.
              </p>

              <div className="mb-4 text-sm">
                <span className="text-[#475467] text-xs sm:text-[13px] 2xl:text-[14px]">Still not received? </span>
                <button
                  type="button"
                  disabled={isResending || resendCountdown > 0}
                  onClick={handleResendEmail}
                  className="text-[#2E90FA] hover:text-[#1570EF] font-semibold transition-colors disabled:opacity-50 text-xs sm:text-[13px] 2xl:text-[14px]"
                >
                  {isResending ? "Resending..." : "Resend Email"}
                </button>
                {resendCountdown > 0 && <span className="text-[#475467] text-xs sm:text-[13px] 2xl:text-[14px] font-medium mr-1"> {resendCountdown}s</span>}
              </div>

              {/* Why verify box */}
              <div className="w-full bg-[#F9FAFB] rounded-2xl p-4 sm:p-4 text-left border border-[#F2F4F7]">
                <div className="flex gap-4 flex-col sm:flex-row items-center sm:items-start">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0">
                    <ShieldCheck className="w-6 h-6 text-[#2E90FA] hidden" />
                    <span>
                      <svg className="w-10 h-10 text-[#2E90FA]" id="fi_18359846" enable-background="new 0 0 100 100" viewBox="0 0 100 100"><linearGradient id="SVGID_1_" gradientUnits="userSpaceOnUse" x1="4.023" x2="96.04" y1="-8.569" y2="92.272"><stop offset="0" stop-color="#97e0ff"></stop><stop offset="1" stop-color="#1075ff"></stop></linearGradient><path d="m85.5999985 17.8999996h-.1999969c-12.8000031 0-25.2000008-5.3999996-33.9000016-14.7999997-.7999992-.8-2.2999992-.8-3 0-8.7000008 9.4000001-21.1000004 14.7999997-33.8999977 14.7999997h-.1999998c-1.1000013 0-2.1000004.8999996-2.1000004 2.1000004v22.7000008c0 18.7000008 9.3000002 36.0999947 24.7999954 46.4999962l11.7000008 7.9000015c.3000002.1999969.7000017.4000015 1.2000017.4000015s.7999992-.0999985 1.2000008-.4000015l11.7000008-7.9000015c15.5-10.4000015 24.7999954-27.7999954 24.7999954-46.4999962v-22.8000012c-.0999985-1.1000004-1.0000001-2-2.0999985-2zm-21.6536141 26.0360661-14.6038894 15.8556518c-.7510605.834507-1.8359184 1.2517624-2.9207802 1.2517624-1.0848579 0-2.1697197-.5007057-2.9207764-1.2517624l-7.3436661-7.9278259c-1.5021172-1.6690178-1.4186668-4.1725426.250351-5.6746559 1.669014-1.5021133 4.1725349-1.418663 5.6746483.2503548l4.4228935 4.7566948 11.6831131-12.6010743c1.5021133-1.669014 4.0056381-1.7524643 5.6746559-.250351 1.5021172 1.4186669 1.5855675 3.9221879.0834503 5.5912057z" fill="url(#SVGID_1_)"></path></svg>
                    </span>
                  </div>
                  <div>
                    <h3 className="font-bold text-[#101828] mb-3 text-xs sm:text-[13px] 2xl:text-[14px]">Why verify your email?</h3>
                    <ul className="space-y-2.5">
                      {[
                        "Secure your account",
                        "Enable login access",
                        "Protect your company data"
                      ].map((item, i) => (
                        <li key={i} className="flex items-center gap-3 text-xs sm:text-[13px] 2xl:text-[14px] text-[#475467]">
                          <CheckCircle2 className="w-4 h-4 text-[#12B76A] flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Bottom links */}
          <div className="mt-4 flex justify-center items-center gap-4 text-sm font-medium">
            <span className="text-[#475467] text-xs sm:text-[13px] 2xl:text-[14px]">Need help?</span>
            <a href='https://archescrm.com/contact-us.php' target='_blank' className="text-[#2E90FA] hover:text-[#1570EF] transition-colors text-xs sm:text-[13px] 2xl:text-[14px]">Contact support</a>
            <a href='https://archescrm.com/faq.php' target='_blank' className="text-[#2E90FA] hover:text-[#1570EF] transition-colors text-xs sm:text-[13px] 2xl:text-[14px]">FAQ</a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('space-y-6', className)}
        {...props}
      >
        <>
          {submitStatus.type && (
            <Alert variant={submitStatus.type === 'error' ? 'destructive' : 'default'} className={cn(
              submitStatus.type === 'success' ? 'border-green-500/50 text-green-700 bg-green-50 [&>svg]:text-green-700' : '',
              submitStatus.type === 'error' ? 'border-red-200 text-red-700 bg-red-50 [&>svg]:text-red-700' : ''
            )}>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {submitStatus.message}
              </AlertDescription>
            </Alert>
          )}

          <div className=''>
            <div className="bg-card ">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 2xl:gap-5">
                <FormField
                  control={form.control}
                  name='name'
                  render={({ field }) => (
                    <FormItem className="block space-y-2">
                      <FormLabel>Company Name <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input
                          placeholder='Enter Company Name'
                          className="h-[40px] w-full border focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md"
                          {...field}
                          onBlur={field.onBlur}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='email'
                  render={({ field }) => (
                    <FormItem className="block space-y-2">
                      <FormLabel>Company Email <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input
                          placeholder='Enter Company Email'
                          type='email'
                          className="h-[40px] w-full border focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md"
                          {...field}
                          onChange={(e) => {
                            const value = e.target.value
                            if (value.length > 64) {
                              field.onChange(value.slice(0, 64))
                              form.setError('email', {
                                type: 'manual',
                                message: 'Email must be at most 64 characters long'
                              })
                              return
                            }

                            field.onChange(value)
                            if (form.formState.errors.email?.message === 'Email must be at most 64 characters long') {
                              form.clearErrors('email')
                            }
                          }}
                          onBlur={(e) => {
                            field.onChange(e.target.value.trim().toLowerCase())
                            field.onBlur()
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem className="block space-y-2">
                      <FormLabel>
                        Phone Number <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <div className="flex flex-col gap-1 w-full relative">
                          <PhoneInput
                            placeholder='Enter Phone Number'
                            country={defaultCountry}
                            value={field.value}
                            onChange={(value, data: any) => {
                              const isoCode = data?.countryCode || "";
                              const dialCode = data?.dialCode || "";

                              // If country changed → clear error
                              if (lastCountry.current && lastCountry.current !== isoCode) {
                                clearError("phone");
                              }

                              lastCountry.current = isoCode;

                              let newPhone = value;
                              if (isoCode) {
                                const rules = countryPhoneRules[isoCode.toUpperCase()];
                                if (rules) {
                                  const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules;
                                  const dialCodeLen = dialCode ? dialCode.length : 0;
                                  if (value.length > dialCodeLen + maxDigits) {
                                    newPhone = value.substring(0, dialCodeLen + maxDigits);
                                  }
                                }
                              }

                              if (newPhone !== value) {
                                field.onChange(value);
                                setTimeout(() => field.onChange(newPhone), 0);
                              } else {
                                field.onChange(newPhone);
                              }

                              setPhoneIso(isoCode);
                              setPhoneCountryCode(dialCode);
                            }}
                            onBlur={() => {
                              field.onBlur();

                              // 🔥 Validate using your custom validator
                              handleChange(
                                "phone",
                                field.value || "",
                                "Phone Number"
                              );
                            }}
                            inputProps={{
                              name: "phone",
                              required: true,
                              autoFocus: false,
                              className: `w-full h-[40px] pl-12 py-2 pr-2 text-sm bg-white text-foreground border rounded-md focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 ${validatorErrors.phone ? "border-red-500" : "border-gray-300"}`
                            }}
                            containerClass={`w-full ${validatorErrors.phone ? "ring-1 ring-red-500 rounded-md" : ""}`}
                            inputClass="w-full h-[40px] px-3 py-2 text-sm bg-background text-foreground border border-gray-300 rounded-md focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                            buttonClass={`border-r h-[40px] px-3 ${validatorErrors.phone ? "border-red-500" : "border-gray-300"}`}
                            dropdownClass="border border-gray-300 bg-background text-foreground z-50"
                            enableSearch
                            searchPlaceholder="Search countries..."
                          />
                          {validatorErrors.phone && (
                            <p className="text-destructive text-xs mt-1">
                              {validatorErrors.phone}
                            </p>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <SearchableSelectField
                  name="industry"
                  label="Industry"
                  placeholder={isLoadingCategories ? "Loading..." : "Select Industry"}
                  options={sortedCategories.map((cat) => ({
                    label: cat.name,
                    value: cat.id.toString(),
                  }))}
                  form={form}
                  loading={isLoadingCategories || isErrorCategories}
                />

                <FormField
                  control={form.control}
                  name='identifier'
                  render={({ field }) => (
                    <FormItem className="hidden">
                      <FormControl>
                        <Input type="hidden" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='address'
                  render={({ field }) => (
                    <FormItem className='mb-4 2xl:mb-5 lg:col-span-2 block space-y-2'>
                      <FormLabel>Company Address <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input placeholder='Enter Company Address' className="h-[40px] w-full border focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md" maxLength={300} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>



            <div className="bg-card mb-3 2xl:mb-4">
              <div className="grid grid-cols-1 lg:grid-cols-2  gap-4 2xl:gap-5">
                <FormField
                  control={form.control}
                  name='password'
                  render={({ field, fieldState }) => (
                    <FormItem className="block space-y-2">
                      <FormLabel>Password <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <div className="relative">
                          <PasswordInput placeholder='Enter Password' className="h-[40px] w-full" {...field} error={!!fieldState.error} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='password_confirmation'
                  render={({ field, fieldState }) => (
                    <FormItem className="block space-y-2">
                      <FormLabel>Confirm Password <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <div className="relative">
                          <PasswordInput placeholder='Enter Confirm Password' className="h-[40px] w-full" {...field} error={!!fieldState.error} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2 flex gap-1">
                <AlertCircle className='h-4 w-4 text-muted-foreground' />
                Password Must be at least 8 characters and contain at least one uppercase letter
              </p>
            </div>
          </div>

          <div className="flex justify-center pt-0">
            <Button
              className='w-full lg:w-auto px-6 md:px-12 py-3 text-md md:text-lg min-w-[240px] md:min-w-[300px]'
              disabled={!canSubmit}
              type='submit'
              size="lg"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Creating Your Account...
                </>
              ) : (
                'Create Account'
              )}
            </Button>
          </div>
        </>
      </form>
    </Form>
  )
}
