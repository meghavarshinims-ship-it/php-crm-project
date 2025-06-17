import { HTMLAttributes, useState, useEffect } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from '@tanstack/react-router'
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
import { toast } from 'sonner'
import { CheckCircle, XCircle, Loader2, Globe, Building2, RefreshCw } from 'lucide-react'
import { api, handleApiError } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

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
      .min(1, { message: 'Please enter phone number' })
      .refine((value) => {
        // Remove all non-digit characters
        const cleaned = value.replace(/\D/g, '')
        
        // Check for 10-digit number starting with 6-9
        if (cleaned.length === 10 && /^[6-9]\d{9}$/.test(cleaned)) {
          return true
        }
        
        // Check for 12-digit number starting with 91 followed by valid mobile number
        if (cleaned.length === 12 && /^91[6-9]\d{9}$/.test(cleaned)) {
          return true
        }
        
        return false
      }, { 
        message: 'Please enter a valid Indian phone number (10 digits starting with 6-9)' 
      }),
    address: z
      .string()
      .min(1, { message: 'Please enter address' })
      .min(5, { message: 'Address must be at least 5 characters long' }),
    subdomain: z
      .string()
      .min(1, { message: 'Please enter subdomain' })
      .min(3, { message: 'Subdomain must be at least 3 characters long' })
      .regex(/^[a-z0-9-]+$/, { message: 'Subdomain can only contain lowercase letters, numbers, and hyphens' }),
    password: z
      .string()
      .min(1, { message: 'Please enter your password' })
      .min(8, { message: 'Password must be at least 8 characters long' }),
    password_confirmation: z
      .string()
      .min(1, { message: 'Please confirm your password' }),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords don't match",
    path: ['password_confirmation'],
  })

// Helper function to generate subdomain from company name
function generateSubdomain(companyName: string): string {
  if (!companyName) return ''
  
  return companyName
    .toLowerCase()
    .trim()
    // Remove special characters except spaces and hyphens
    .replace(/[^a-z0-9\s-]/g, '')
    // Replace multiple spaces with single space
    .replace(/\s+/g, ' ')
    // Replace spaces with hyphens
    .replace(/\s/g, '-')
    // Replace multiple hyphens with single hyphen
    .replace(/-+/g, '-')
    // Remove leading/trailing hyphens
    .replace(/^-|-$/g, '')
    // Limit to 63 characters (DNS limitation)
    .substring(0, 63)
}

// Helper function to format Indian phone number
function formatIndianPhoneNumber(value: string): string {
  // Remove all non-digit characters
  const cleaned = value.replace(/\D/g, '')
  
  // Handle different input scenarios
  if (cleaned.length === 0) return ''
  
  // Check if it starts with 91 (country code)
  if (cleaned.startsWith('91')) {
    const withoutCountryCode = cleaned.substring(2)
    
    // If we have exactly 10 digits after 91 (complete number)
    if (withoutCountryCode.length === 10) {
      return `+91 ${withoutCountryCode.substring(0, 5)} ${withoutCountryCode.substring(5)}`
    }
    // If we have less than 10 digits after 91 (user still typing)
    else if (withoutCountryCode.length < 10) {
      if (withoutCountryCode.length <= 5) {
        return `+91 ${withoutCountryCode}`
      } else {
        return `+91 ${withoutCountryCode.substring(0, 5)} ${withoutCountryCode.substring(5)}`
      }
    }
    // If more than 10 digits after 91, truncate to 10
    else {
      const truncated = withoutCountryCode.substring(0, 10)
      return `+91 ${truncated.substring(0, 5)} ${truncated.substring(5)}`
    }
  }
  
  // Handle regular 10-digit number (without country code)
  if (cleaned.length <= 10) {
    // Check if first digit is valid for Indian mobile (6-9)
    if (cleaned.length > 0 && !['6', '7', '8', '9'].includes(cleaned[0])) {
      // If first digit is not 6-9, might be incomplete country code
      // Let user continue typing
      return cleaned
    }
    
    if (cleaned.length <= 5) {
      return cleaned
    } else if (cleaned.length === 10) {
      return `${cleaned.substring(0, 5)} ${cleaned.substring(5)}`
    } else {
      return `${cleaned.substring(0, 5)} ${cleaned.substring(5)}`
    }
  }
  
  // If more than 10 digits and doesn't start with 91
  // Might be user typing country code + number
  if (cleaned.length === 11 && cleaned.startsWith('9')) {
    // Could be 91 + 9-digit number, treat as incomplete
    return cleaned
  }
  
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    const phoneNumber = cleaned.substring(2)
    return `+91 ${phoneNumber.substring(0, 5)} ${phoneNumber.substring(5)}`
  }
  
  // Fallback for other cases
  if (cleaned.length > 10) {
    const truncated = cleaned.substring(0, 10)
    if (truncated.length <= 5) {
      return truncated
    } else {
      return `${truncated.substring(0, 5)} ${truncated.substring(5)}`
    }
  }
  
  return cleaned
}

// Helper function to get clean phone number for API
function getCleanPhoneNumber(formattedPhone: string): string {
  const cleaned = formattedPhone.replace(/\D/g, '')
  
  // If it's 12 digits starting with 91, return as is
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    return `+${cleaned}`
  }
  
  // If it's 10 digits, add country code
  if (cleaned.length === 10) {
    return `+91${cleaned}`
  }
  
  // Return as formatted if it already has country code
  if (formattedPhone.startsWith('+91')) {
    return formattedPhone.replace(/\s/g, '')
  }
  
  return formattedPhone
}

export function SignUpForm({ className, ...props }: SignUpFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error' | null
    message: string
  }>({ type: null, message: '' })
  const [subdomainChecking, setSubdomainChecking] = useState(false)
  const [subdomainAvailable, setSubdomainAvailable] = useState<boolean | null>(null)
  const [isSubdomainManuallyEdited, setIsSubdomainManuallyEdited] = useState(false)
  
  const router = useRouter()
  const { isAuthenticated } = useAuth()

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.navigate({ to: '/', replace: true })
    }
  }, [isAuthenticated, router])

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      address: '',
      subdomain: '',
      password: '',
      password_confirmation: '',
    },
  })

  // Watch company name changes
  const watchCompanyName = form.watch('name')
  const watchSubdomain = form.watch('subdomain')

  // Auto-generate subdomain when company name changes (only if not manually edited)
  useEffect(() => {
    if (watchCompanyName && !isSubdomainManuallyEdited) {
      const generatedSubdomain = generateSubdomain(watchCompanyName)
      if (generatedSubdomain !== watchSubdomain && generatedSubdomain) {
        form.setValue('subdomain', generatedSubdomain, { 
          shouldValidate: true,
          shouldDirty: true 
        })
        
        // Reset availability status when auto-generating
        setSubdomainAvailable(null)
        
        // Auto-check availability for generated subdomain
        if (generatedSubdomain.length >= 3) {
          checkSubdomainAvailability(generatedSubdomain)
        }
      }
    }
  }, [watchCompanyName, isSubdomainManuallyEdited, form, watchSubdomain])

  // Function to check subdomain availability using api.ts
  const checkSubdomainAvailability = async (subdomain: string) => {
    if (subdomain.length < 3) {
      setSubdomainAvailable(null)
      return
    }
    
    setSubdomainChecking(true)
    setSubdomainAvailable(null) // Reset status while checking
    
    try {
      console.log(`Checking subdomain availability for: ${subdomain}`)
      const response = await api.company.checkSubdomain(subdomain)
      
      console.log('Subdomain check response:', response.data)
      
      if (response.data && typeof response.data.available === 'boolean') {
        setSubdomainAvailable(response.data.available)
        
        if (response.data.available) {
          console.log(`✅ Subdomain "${subdomain}" is available`)
        } else {
          console.log(`❌ Subdomain "${subdomain}" is already taken`)
          toast.warning('Subdomain Unavailable', {
            description: `"${subdomain}" is already taken. Please try a different one.`,
            duration: 3000,
          })
        }
      } else {
        console.warn('Invalid response format from subdomain check API')
        setSubdomainAvailable(null)
        toast.error('Subdomain Check Failed', {
          description: 'Unable to verify subdomain availability. Please try again.',
          duration: 3000,
        })
      }
    } catch (error: any) {
      console.error('Error checking subdomain:', error)
      setSubdomainAvailable(null)
      
      // More detailed error handling
      if (error.response) {
        const status = error.response.status
        switch (status) {
          case 409:
            // Subdomain already exists
            setSubdomainAvailable(false)
            toast.warning('Subdomain Taken', {
              description: `"${subdomain}" is already registered.`,
              duration: 3000,
            })
            break
          case 422:
            // Invalid subdomain format
            toast.error('Invalid Subdomain', {
              description: 'Please check your subdomain format and try again.',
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

  // Handle manual subdomain editing
  const handleSubdomainChange = (value: string) => {
    setIsSubdomainManuallyEdited(true)
    const formattedValue = generateSubdomain(value)
    
    return formattedValue
  }

  // Reset manual editing flag when company name is focused
  const handleCompanyNameFocus = () => {
    setIsSubdomainManuallyEdited(false)
  }

  // Regenerate subdomain from company name
  const regenerateSubdomain = () => {
    const companyName = form.getValues('name')
    if (companyName) {
      const newSubdomain = generateSubdomain(companyName)
      form.setValue('subdomain', newSubdomain, { 
        shouldValidate: true,
        shouldDirty: true 
      })
      setIsSubdomainManuallyEdited(false)
      
      // Check availability of new subdomain
      if (newSubdomain.length >= 3) {
        checkSubdomainAvailability(newSubdomain)
      }
    }
  }

  // Check subdomain availability when it changes
  useEffect(() => {
    if (watchSubdomain && watchSubdomain.length >= 3) {
      // Clear previous status
      setSubdomainAvailable(null)
      
      const timeoutId = setTimeout(() => {
        checkSubdomainAvailability(watchSubdomain)
      }, 800) // 800ms debounce to avoid too many API calls

      return () => clearTimeout(timeoutId)
    } else {
      setSubdomainAvailable(null)
      setSubdomainChecking(false)
    }
  }, [watchSubdomain])

  // Additional validation before form submission
  const validateSubdomainBeforeSubmit = async () => {
    const currentSubdomain = form.getValues('subdomain')
    
    if (!currentSubdomain || currentSubdomain.length < 3) {
      toast.error('Invalid Subdomain', {
        description: 'Please enter a valid subdomain.',
        duration: 3000,
      })
      return false
    }

    // If we don't have availability status, check it now
    if (subdomainAvailable === null) {
      toast.info('Checking Subdomain', {
        description: 'Verifying subdomain availability...',
        duration: 2000,
      })
      
      await checkSubdomainAvailability(currentSubdomain)
      
      // Wait a bit for the API response
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(subdomainAvailable === true)
        }, 1000)
      })
    }

    return subdomainAvailable === true
  }

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)
    setSubmitStatus({ type: null, message: '' })

    try {
      // Pre-submission subdomain validation
      const isSubdomainValid = await validateSubdomainBeforeSubmit()
      
      if (!isSubdomainValid) {
        toast.error('Subdomain Unavailable', {
          description: 'Please choose a different subdomain before proceeding.',
          duration: 4000,
        })
        setIsLoading(false)
        return
      }

      // Final check: ensure subdomain is available
      if (subdomainAvailable !== true) {
        toast.error('Subdomain Not Verified', {
          description: 'Please wait for subdomain verification to complete.',
          duration: 3000,
        })
        setIsLoading(false)
        return
      }

      // Clean phone number for API submission
      const cleanPhoneNumber = getCleanPhoneNumber(data.phone)

      console.log('Submitting registration with data:', {
        ...data,
        phone: cleanPhoneNumber,
        password: '[HIDDEN]',
        password_confirmation: '[HIDDEN]'
      })

      // Use api.auth.register from api.ts
      const response = await api.auth.register({
        name: data.name,
        email: data.email,
        phone: cleanPhoneNumber,
        address: data.address,
        subdomain: data.subdomain,
        password: data.password,
        password_confirmation: data.password_confirmation
      })

      if (response.data.success) {
        setSubmitStatus({
          type: 'success',
          message: 'Company registered successfully! Please sign in with your credentials.'
        })

        toast.success('Registration Successful!', {
          description: `${data.name} has been created successfully! Redirecting...`,
          duration: 4000,
        })

        // Reset form
        form.reset()
        setSubdomainAvailable(null)
        setIsSubdomainManuallyEdited(false)

        // Redirect to company subdomain
        setTimeout(() => {
          window.location.href = response.data.data.company.subdomain_url
        }, 1500)
        
      } else {
        throw new Error(response.data.message || 'Registration failed')
      }
    } catch (error: any) {
      console.error('Registration error:', error)
      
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
              toast.error('Subdomain Error', {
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

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('space-y-6', className)}
        {...props}
      >
        {/* Status Messages */}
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

        {/* Company Information Section */}
        <div className="bg-card border rounded-lg p-6">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Company Information
          </h3>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Name *</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder='Acme Corporation' 
                      className="h-11" 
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
                  <FormLabel>Company Email *</FormLabel>
                  <FormControl>
                    <Input placeholder='admin@company.com' type='email' className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='phone'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone Number *</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder='+91 98765 43210' 
                      type='tel' 
                      className="h-11" 
                      {...field}
                      onChange={(e) => {
                        const formatted = formatIndianPhoneNumber(e.target.value)
                        field.onChange(formatted)
                      }}
                    />
                  </FormControl>
                 
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='address'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Address *</FormLabel>
                  <FormControl>
                    <Input placeholder='123 Business Street, City, State' className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* Domain Configuration Section */}
        <div className="bg-card border rounded-lg p-6">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5" />
            Your Domain Setup
          </h3>
          
          <FormField
            control={form.control}
            name='subdomain'
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center justify-between">
                  <span>Choose Your Subdomain *</span>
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
                    <div className="flex w-full">
                      <Input 
                        placeholder='your-company' 
                        className="rounded-r-none border-r-0 h-11 flex-1"
                        {...field}
                        onChange={(e) => {
                          const formattedValue = handleSubdomainChange(e.target.value)
                          field.onChange(formattedValue)
                        }}
                      />
                      <div className="flex items-center px-4 bg-muted border border-l-0 rounded-r-md text-sm text-muted-foreground min-w-fit whitespace-nowrap h-11">
                        .archescrm.local
                      </div>
                    </div>
                    
                    {/* Status indicator - only show when there's a value */}
                    {field.value && field.value.length >= 3 && (
                      <div className="absolute inset-y-0 right-32 flex items-center pr-3 pointer-events-none">
                        {subdomainChecking && (
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        )}
                        {!subdomainChecking && subdomainAvailable === true && (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        )}
                        {!subdomainChecking && subdomainAvailable === false && (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                      </div>
                    )}
                  </div>
                </FormControl>
                
                {/* Status messages - fixed height container to prevent layout shift */}
                <div className="space-y-2 min-h-[100px]">
                  {/* Availability status - fixed position */}
                  <div className="h-6 flex items-center">
                    {field.value && field.value.length >= 3 && subdomainAvailable === true && (
                      <p className="text-sm text-green-600 flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" />
                        Great! This subdomain is available
                      </p>
                    )}
                    {field.value && field.value.length >= 3 && subdomainAvailable === false && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <XCircle className="w-4 h-4" />
                        This subdomain is already taken
                      </p>
                    )}
                    {field.value && field.value.length >= 3 && subdomainChecking && (
                      <p className="text-sm text-blue-600 flex items-center gap-1">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Checking availability...
                      </p>
                    )}
                  </div>
                  
                  {/* Custom edit indicator - fixed position */}
                  <div className="h-5 flex items-center">
                    {isSubdomainManuallyEdited && (
                      <p className="text-xs text-blue-600 flex items-center gap-1">
                        ✏️ You've customized this subdomain
                      </p>
                    )}
                  </div>
                  
                  {/* URL preview - always show */}
                  <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                    <p className="text-sm text-blue-700 font-medium">Your company URL will be:</p>
                    <p className="text-sm text-blue-600 font-mono">
                      https://{field.value || 'your-company'}.archescrm.local
                    </p>
                  </div>
                </div>
                
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Security Section */}
        <div className="bg-card border rounded-lg p-6">
          <h3 className="text-xl font-semibold mb-4">Security Settings</h3>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <FormField
              control={form.control}
              name='password'
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel>Password *</FormLabel>
                  <FormControl>
                    <PasswordInput placeholder='Enter secure password' className="h-11" {...field} />
                  </FormControl>
                  <p className="text-xs text-muted-foreground mt-1">
                    Must be at least 8 characters long
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name='password_confirmation'
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel>Confirm Password *</FormLabel>
                  <FormControl>
                    <PasswordInput placeholder='Confirm your password' className="h-11" {...field} />
                  </FormControl>
                  <div className="h-5"></div> {/* Spacer to match the height of the helper text */}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-center pt-6">
          <Button 
            className='w-full lg:w-auto px-12 py-3 text-lg min-w-[300px]' 
            disabled={
              isLoading || 
              subdomainChecking || 
              subdomainAvailable === false || 
              subdomainAvailable === null ||
              !watchSubdomain ||
              watchSubdomain.length < 3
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