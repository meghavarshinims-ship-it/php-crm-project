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
import {
  //  CheckCircle, XCircle,
   Loader2,
    // Globe, Building2, RefreshCw
} from 'lucide-react'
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
      .min(2, { message: 'Company name must be at least 2 characters long' }),
    email: z
      .string()
      .min(1, { message: 'Please enter your email' })
      .email({ message: 'Invalid email address' }),
    phone: z
      .string()
      .min(1, { message: 'Please enter phone number' }), // Make it required, not optional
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
    // Custom validation for phone at form level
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
  const [phoneCountryCode, setPhoneCountryCode] = useState<string>('91') // Add this line
  const [defaultCountry, setDefaultCountry] = useState<string>('in')

  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const { identifier } = useParams({ strict: false })

  // Add this useEffect to detect user's country
  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        // Method 1: Use a free IP geolocation service
        const response = await fetch('https://ipapi.co/json/')
        const data = await response.json()
        
        if (data.country_code) {
          const detectedCountry = data.country_code.toLowerCase()
          //alert(detectedCountry);
          setDefaultCountry(detectedCountry)
          
          // Also set the country code for phone
          if (data.country_calling_code) {
            setPhoneCountryCode(data.country_calling_code.replace('+', ''))
          }
        }
      } catch (error) {
        console.log('Could not detect country, using default')
         setDefaultCountry('in')
         setPhoneCountryCode('91')
        // Keep default values if detection fails
      }
    }

    detectUserCountry()
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      router.navigate({ to: `/${identifier}/`, replace: true })
    }
  }, [isAuthenticated, router])

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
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

  // Keep phoneValue in sync with form
  useEffect(() => {
    setPhoneValue(form.getValues('phone') || '')
  }, [])

  useEffect(() => {
    form.setValue('phone', phoneValue, { shouldValidate: true })
  }, [phoneValue])

  const watchCompanyName = form.watch('name')
  const watchSubdomain = form.watch('identifier')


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
  }, [watchCompanyName, isSubdomainManuallyEdited, form, watchSubdomain])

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
        setSubdomainAvailable(response.data.available)
        if (!response.data.available) {
          toast.warning('Identifier Unavailable', {
            description: `"${subdomain}" is already taken. Please try a different one.`,
            duration: 3000,
          })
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
            // Subdomain already exists
            setSubdomainAvailable(false)
            toast.warning('Identifier Taken', {
              description: `"${subdomain}" is already registered.`,
              duration: 3000,
            })
            break
          case 422:
            // Invalid identifier format
            toast.error('Invalid Identifier', {
              description: 'Please check your Identifier format and try again.',
              duration: 3000,
            })
            break
          case 500:
            // Server error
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

  // const handleSubdomainChange = (value: string) => {
  //   setIsSubdomainManuallyEdited(true)
  //   const formattedValue = generateSubdomain(value)
  //   return formattedValue
  // }

  const handleCompanyNameFocus = () => {
    setIsSubdomainManuallyEdited(false)
  }

  // const regenerateSubdomain = () => {
  //   const companyName = form.getValues('name')
  //   if (companyName) {
  //     const newSubdomain = generateSubdomain(companyName)
  //     form.setValue('identifier', newSubdomain, {
  //       shouldValidate: true,
  //       shouldDirty: true
  //     })
  //     setIsSubdomainManuallyEdited(false)
  //     if (newSubdomain.length >= 3) {
  //       checkSubdomainAvailability(newSubdomain)
  //     }
  //   }
  // }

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
            // Validation errors - could include subdomain issues
            if (data.errors && data.errors.subdomain) {
              toast.error('Identifier Error', {
                description: data.errors.subdomain[0] || 'Invalid subdomain.',
                duration: 5000,
              })
              // Reset subdomain availability to force re-check
              setSubdomainAvailable(null)
            } else {
              toast.error('Validation Error', {
                description: errorMessage,
                duration: 5000,
              })
            }
            break
          case 409:
            // Conflict - subdomain or email already exists
            toast.error('Already Exists', {
              description: 'A company with this email or subdomain already exists.',
              duration: 5000,
            })
            // Reset subdomain availability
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
  // Get the current phone value
  const watchPhone = form.watch('phone')

  // Check if phone is valid
  const isPhoneValid = () => {
    if (!watchPhone || watchPhone === '') return false
    const cleaned = watchPhone.replace(/\D/g, '')
    return cleaned.length >= 10 && cleaned.length <= 15
  }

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
          {/* <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Company Information
          </h3> */}
          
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
                  <FormMessage />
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
                  <FormMessage />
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
                        // Extract and store country code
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
                  {/* <FormMessage /> */}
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
                  <FormMessage />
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
                  <Input placeholder='123 Business Street, City, State' className="h-[40px] w-full border border-[#F4F3FF] focus:outline-none focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md mb-4" maxLength={300} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

        {/* <div className="bg-card border rounded-lg p-6 mb-3">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5" />
            Your Company URL
          </h3>

          <FormField
            control={form.control}
            name='identifier'
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center justify-between">
                  <span>Choose Your Company Identifier <span className="text-destructive">*</span></span>
                  {isSubdomainManuallyEdited && watchCompanyName && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={regenerateSubdomain}
                      className="h-6 px-2 text-xs text-muted-foreground hover:text-primary"
                    >
                      <RefreshCw className="w-3 h-3 mr-1" />
                      Auto-generate
                    </Button>
                  )}
                </FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input
                      placeholder='your-company'
                      className="h-11"
                      {...field}
                      onChange={(e) => {
                        const formattedValue = handleSubdomainChange(e.target.value)
                        field.onChange(formattedValue)
                      }}
                    />
                  </div>
                </FormControl>
                <div className="space-y-2 min-h-[100px]">
                  <div className="h-6 flex items-center">
                    {field.value && field.value.length >= 3 && subdomainAvailable === true && (
                      <p className="text-sm text-green-600 flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" />
                        Great! This identifier is available
                      </p>
                    )}
                    {field.value && field.value.length >= 3 && subdomainAvailable === false && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <XCircle className="w-4 h-4" />
                        This identifier is already taken
                      </p>
                    )}
                    {field.value && field.value.length >= 3 && subdomainChecking && (
                      <p className="text-sm text-blue-600 flex items-center gap-1">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Checking availability...
                      </p>
                    )}
                  </div>
                  <div className="h-5 flex items-center">
                    {isSubdomainManuallyEdited && (
                      <p className="text-xs text-blue-600 flex items-center gap-1">
                        ✏️ You've customized this identifier
                      </p>
                    )}
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                    <p className="text-sm text-blue-700 font-medium">Your company URL will be:</p>
                    <p className="text-sm text-blue-600 font-mono">
                      {typeof window !== "undefined" ? window.location.origin : ''}/{field.value || 'your-company'}
                    </p>
                  </div>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div> */}

        <div className="bg-card mb-3">
          {/* <h3 className="text-xl font-semibold mb-4">Security Settings</h3> */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name='password'
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel>Password <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <PasswordInput placeholder='Enter secure password' className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='password_confirmation'
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel>Confirm Password <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <PasswordInput placeholder='Confirm your password' className="h-11" {...field} />
                  </FormControl>
                  {/* <div className="h-5"></div> */}
                  <FormMessage />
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
            className='w-full lg:w-auto px-12 py-3 text-lg min-w-[300px]' 
            disabled={
              isLoading ||
              subdomainChecking ||
              subdomainAvailable === false ||
              subdomainAvailable === null ||
              !watchSubdomain ||
              watchSubdomain.length < 3 ||
              !isPhoneValid()
            }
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