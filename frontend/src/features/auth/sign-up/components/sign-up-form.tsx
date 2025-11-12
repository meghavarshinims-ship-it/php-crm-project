import { HTMLAttributes, useState, useEffect } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter, useParams } from '@tanstack/react-router'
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
import { toast } from '@/lib/toast-utils'
import { Loader2 } from 'lucide-react'
import { api, handleApiError } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import PhoneInput from "react-phone-input-2"
import 'react-phone-input-2/lib/style.css'

type SignUpFormProps = HTMLAttributes<HTMLFormElement>

const formSchema = z
  .object({
    name: z
      .string()
      .min(1, { message: 'Please enter company name' })
      .min(2, { message: 'Company name must be at least 2 characters long' })
      .max(100, { message: 'Company name must be at most 100 characters long' }),
    email: z
      .string()
      .min(1, { message: 'Please enter your email' })
      .email({ message: 'Invalid email address' }),
    phone: z
      .string()
      .min(1, { message: 'Please enter phone number' }),
    industry: z.string().min(1),
    address: z
      .string()
      .min(1, { message: 'Please enter address' })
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
  .refine((data) => {
    const cleaned = data.phone.replace(/\D/g, '')
    return cleaned.length >= 10 && cleaned.length <= 15
  }, {
    message: 'Please enter a valid phone number',
    path: ['phone'],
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

export function SignUpForm({ className, ...props }: SignUpFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error' | null
    message: string
  }>({ type: null, message: '' })
  const [subdomainChecking, setSubdomainChecking] = useState(false)
  const [subdomainAvailable, setSubdomainAvailable] = useState<boolean | null>(null)
  const [isSubdomainManuallyEdited, setIsSubdomainManuallyEdited] = useState(false)
  const [phoneValue, setPhoneValue] = useState('')
  const [phoneCountryCode, setPhoneCountryCode] = useState<string>('91')
  const [defaultCountry, setDefaultCountry] = useState<string>('in')

  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const { identifier } = useParams({ strict: false })

  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const response = await fetch('https://ipapi.co/json/')
        const data = await response.json()
        if (data.country_code) {
          const detectedCountry = data.country_code.toLowerCase()
          setDefaultCountry(detectedCountry)
          if (data.country_calling_code) {
            setPhoneCountryCode(data.country_calling_code.replace('+', ''))
          }
        }
      } catch (error) {
        setDefaultCountry('in')
        setPhoneCountryCode('91')
      }
    }
    detectUserCountry()
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      router.navigate({ to: `/${identifier}/`, replace: true })
    }
  }, [isAuthenticated, router, identifier])

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      industry: '0',
      address: '',
      identifier: '',
      password: '',
      password_confirmation: '',
    },
  })

  // access reactive validity
  const { isValid } = form.formState

  useEffect(() => {
    setPhoneValue(form.getValues('phone') || '')
  }, [form])

  useEffect(() => {
    form.setValue('phone', phoneValue, { shouldValidate: true })
  }, [phoneValue, form])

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

    setSubdomainChecking(true)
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
            toast.warning('Identifier Unavailable', {
              description: `"${subdomain}" is already taken. Please try a different one.`,
              duration: 3000,
            })
          }
        }
      } else {
        setSubdomainAvailable(null)
        toast.error('Identifier Check Failed', {
          description: 'Unable to verify Identifier availability. Please try again.',
          duration: 3000,
        })
      }
    } catch (error: any) {
      setSubdomainAvailable(null)
      if (error.response) {
        const status = error.response.status
        switch (status) {
          case 409:
            setSubdomainAvailable(false)
            toast.warning('Identifier Taken', {
              description: `"${subdomain}" is already registered.`,
              duration: 3000,
            })
            break
          case 422:
            toast.error('Invalid Identifier', {
              description: 'Please check your Identifier format and try again.',
              duration: 3000,
            })
            break
          case 500:
            toast.error('Server Error', {
              description: 'Unable to check subdomain. Please try again later.',
              duration: 3000,
            })
            break
          default:
            toast.error('Connection Error', {
              description: 'Unable to check subdomain availability. Please try again.',
              duration: 3000,
            })
        }
      } else {
        toast.error('Network Error', {
          description: 'Please check your connection and try again.',
          duration: 3000,
        })
      }
    } finally {
      setSubdomainChecking(false)
    }
  }

  const handleCompanyNameFocus = () => {
    setIsSubdomainManuallyEdited(false)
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
      setSubdomainChecking(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchSubdomain])

  const validateSubdomainBeforeSubmit = async () => {
    const currentSubdomain = form.getValues('identifier')
    if (!currentSubdomain || currentSubdomain.length < 3) {
      toast.error('Invalid Subdomain', {
        description: 'Please enter a valid subdomain.',
        duration: 3000,
      })
      return false
    }
    if (subdomainAvailable === null) {
      toast.info('Checking Subdomain', {
        description: 'Verifying subdomain availability...',
        duration: 2000,
      })
      await checkSubdomainAvailability(currentSubdomain)
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(subdomainAvailable === true)
        }, 1000)
      })
    }
    return subdomainAvailable === true
  }

  async function onSubmit(data: FormData) {
    setIsLoading(true)
    setSubmitStatus({ type: null, message: '' })
    try {
      const isSubdomainValid = await validateSubdomainBeforeSubmit()
      if (!isSubdomainValid) {
        toast.error('Identifier Unavailable', {
          description: 'Please choose a different subdomain before proceeding.',
          duration: 4000,
        })
        setIsLoading(false)
        return
      }
      if (subdomainAvailable !== true) {
        toast.error('Identifier Not Verified', {
          description: 'Please wait for subdomain verification to complete.',
          duration: 3000,
        })
        setIsLoading(false)
        return
      }
      const response = await api.auth.register({
        name: data.name,
        email: data.email,
        phone: data.phone,
        crm_type: data.industry,
        address: data.address,
        identifier: data.identifier,
        password: data.password,
        password_confirmation: data.password_confirmation,
        country_code: phoneCountryCode
      })
      if (response.data.success) {
        setSubmitStatus({
          type: 'success',
          message: 'Company registered successfully! Please sign in with your credentials.'
        })
        toast.success('Registration Successful!', {
          description: `${data.name} has been created successfully! please check your email`,
          duration: 4000,
        })
        form.reset()
        setSubdomainAvailable(null)
        setIsSubdomainManuallyEdited(false)
        setTimeout(() => {
          router.navigate({
            to: `/sign-in`,
            replace: true
          })
        }, 4000)
      } else {
        throw new Error(response.data.message || 'Registration failed')
      }
    } catch (error: any) {
      const errorMessage = handleApiError(error)
      setSubmitStatus({
        type: 'error',
        message: errorMessage
      })
      if (error.response) {
        const status = error.response.status
        const data = error.response.data

        switch (status) {
          case 422:
            if (data.errors && data.errors.subdomain) {
              toast.error('Identifier Error', {
                description: data.errors.subdomain[0] || 'Invalid subdomain.',
                duration: 5000,
              })
              setSubdomainAvailable(null)
            } else {
              toast.error('Validation Error', {
                description: errorMessage,
                duration: 5000,
              })
            }
            break
          case 409:
            toast.error('Already Exists', {
              description: 'A company with this email or subdomain already exists.',
              duration: 5000,
            })
            setSubdomainAvailable(false)
            break
          case 500:
            toast.error('Server Error', {
              description: 'Server error. Please try again later.',
              duration: 5000,
            })
            break
          default:
            toast.error('Registration Failed', {
              description: errorMessage,
              duration: 5000,
            })
        }
      } else {
        toast.error('Network Error', {
          description: 'Please check your connection and try again.',
          duration: 5000,
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  const watchPhone = form.watch('phone')
  const isPhoneValid = () => {
    if (!watchPhone || watchPhone === '') return false
    const cleaned = watchPhone.replace(/\D/g, '')
    return cleaned.length >= 10 && cleaned.length <= 15
  }

  // form validity + domain + phone validations
  const canSubmit = !!(
    isValid &&
    subdomainAvailable === true &&
    isPhoneValid() &&
    !subdomainChecking &&
    !isLoading
  )

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('space-y-6', className)}
        {...props}
      >
        {submitStatus.type && (
          <div className={cn(
            'p-4 rounded-lg text-sm border',
            submitStatus.type === 'success'
              ? 'bg-green-50 text-green-700 border-green-200'
              : 'bg-red-50 text-red-700 border-red-200'
          )}>
            {submitStatus.message}
          </div>
        )}

        <div className=''>
          <div className="bg-card mb-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Input
                        placeholder='Arches Construction'
                        className="h-[40px] w-full border border-[#F4F3FF] focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md"
                        {...field}
                        onFocus={handleCompanyNameFocus}
                      />
                    </FormControl>
                    <div className="lg:lg:min-h-[24px]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='email'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Email <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Input placeholder='admin@company.com' type='email' className="h-[40px] w-full border border-[#F4F3FF] focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md" {...field} />
                    </FormControl>
                    <div className="lg:min-h-[24px]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Phone Number <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <PhoneInput
                        country={defaultCountry}
                        value={phoneValue}
                        onChange={(value, data) => {
                          setPhoneValue(value)
                          field.onChange(value)
                          if (data && typeof data === 'object' && 'dialCode' in data && typeof data.dialCode === 'string') {
                            setPhoneCountryCode(data.dialCode)
                          }
                        }}
                        inputProps={{
                          name: "phone",
                          required: true,
                          autoFocus: false,
                          className: "w-full h-[40px] px-12 py-2 text-sm bg-background text-foreground border border-input rounded-md focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                        }}
                        containerClass="w-full"
                        inputClass="w-full h-[40px] px-3 py-2 text-sm bg-background text-foreground border border-input rounded-md focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                        buttonClass="border-input bg-background border-r h-[40px] px-3"
                        dropdownClass="border border-input bg-background text-foreground z-50"
                        enableSearch
                        searchPlaceholder="Search countries..."
                      />
                    </FormControl>
                    <div className="lg:min-h-[24px]" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="industry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry</FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger className="data-[size=default]:h-[40px] w-full border border-[#F4F3FF] focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md">
                          <SelectValue placeholder="Select an industry" />
                        </SelectTrigger>
                        <SelectContent className='w-full'>
                          <SelectItem value="general">General</SelectItem>
                          <SelectItem value="homeBuilder">Home Builder</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <div className="lg:min-h-[24px]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
            </div>
          </div>

          <FormField
            control={form.control}
            name='address'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Company Address <span className="text-destructive">*</span></FormLabel>
                <FormControl>
                  <Input placeholder='123 Business Street, City, State' className="h-[40px] w-full border border-[#F4F3FF] focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md" maxLength={300} {...field} />
                </FormControl>
                <div className="min-h-[15px] lg:min-h-[24px]">
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />

          <div className="bg-card mb-3">
            <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-4">
              <FormField
                control={form.control}
                name='password'
                render={({ field }) => (
                  <FormItem className='[grid-template-rows:18px_40px_auto] pt-2 md:pt-0'>
                    <FormLabel>Password <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <div className="relative">
                        <PasswordInput placeholder='Enter secure password' className="h-[40px] w-full" {...field} />
                      </div>
                    </FormControl>
                    <div className="min-h-[15px] lg:min-h-[24px]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='password_confirmation'
                render={({ field }) => (
                  <FormItem className='[grid-template-rows:18px_40px_auto] pt-2 md:pt-0'>
                    <FormLabel>Confirm Password <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <div className="relative">
                        <PasswordInput placeholder='Confirm your password' className="h-[40px] w-full" {...field} />
                      </div>
                    </FormControl>
                    <div className="min-h-[15px] lg:min-h-[24px]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Must be at least 8 characters long and contain at least one uppercase letter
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
              'Create Company Account'
            )}
          </Button>
        </div>
      </form>
    </Form>
  )
}