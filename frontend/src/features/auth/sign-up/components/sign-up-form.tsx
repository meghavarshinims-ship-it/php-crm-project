import { HTMLAttributes, useState } from 'react'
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
import { toast } from 'sonner'
import { CheckCircle, XCircle, Loader2, Globe } from 'lucide-react'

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
      .min(10, { message: 'Phone number must be at least 10 characters long' }),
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
      .min(7, { message: 'Password must be at least 7 characters long' }),
    password_confirmation: z
      .string()
      .min(1, { message: 'Please confirm your password' }),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords don't match",
    path: ['password_confirmation'],
  })

// API Configuration
const API_BASE_URL = 'http://localhost/hexagonitsolutions/crm/backend/public/api'

interface ApiResponse {
  success: boolean
  message: string
  data?: {
    company: {
      id: number
      name: string
      subdomain: string
      subdomain_url: string
    }
    user: {
      id: number
      name: string
      email: string
      role: string
    }
  }
  error?: string
}

export function SignUpForm({ className, ...props }: SignUpFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error' | null
    message: string
  }>({ type: null, message: '' })
  const [subdomainChecking, setSubdomainChecking] = useState(false)
  const [subdomainAvailable, setSubdomainAvailable] = useState<boolean | null>(null)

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

  // Function to check subdomain availability
  const checkSubdomainAvailability = async (subdomain: string) => {
    if (subdomain.length < 3) return
    
    setSubdomainChecking(true)
    try {
      const response = await fetch(`${API_BASE_URL}/v1/companies/check-subdomain/${subdomain}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        console.error('Subdomain check failed:', response.status, response.statusText)
        setSubdomainAvailable(null)
        return
      }

      const responseText = await response.text()
      
      if (!responseText) {
        console.error('Empty response from subdomain check')
        setSubdomainAvailable(null)
        return
      }

      const result = JSON.parse(responseText)
      console.log('Subdomain check result:', result)
      
      if (result && typeof result.available === 'boolean') {
        setSubdomainAvailable(result.available)
      } else {
        console.error('Invalid response format:', result)
        setSubdomainAvailable(null)
      }
    } catch (error) {
      console.error('Error checking subdomain:', error)
      setSubdomainAvailable(null)
      
      toast.error('Unable to check subdomain availability', {
        description: 'Please try again or contact support',
        duration: 3000,
      })
    } finally {
      setSubdomainChecking(false)
    }
  }

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)

    try {
      const apiData = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        address: data.address,
        subdomain: data.subdomain,
        password: data.password,
        password_confirmation: data.password_confirmation
      }

      const response = await fetch(`${API_BASE_URL}/v1/companies/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(apiData),
      })

      const result: ApiResponse = await response.json()

      if (response.ok && result.success) {
        setSubmitStatus({
          type: 'success',
          message: result.message || 'Company registered successfully!'
        })

        toast.success('Company registered successfully!', {
          description: result.message,
          duration: 5000,
        })

        console.log('Company registered:', result.data)
        form.reset()
        
        // Reset subdomain availability state
        setSubdomainAvailable(null)
        setSubmitStatus({ type: null, message: '' })
        
      } else {
        if (response.status === 422) {
          const errors = result.error || result.message
          setSubmitStatus({
            type: 'error',
            message: errors
          })
          toast.error('Validation Error', {
            description: errors,
            duration: 5000,
          })
        } else {
          setSubmitStatus({
            type: 'error',
            message: result.message || 'Something went wrong. Please try again.'
          })
          toast.error('Registration Failed', {
            description: result.message || 'Something went wrong. Please try again.',
            duration: 5000,
          })
        }
      }
    } catch (error) {
      console.error('Registration error:', error)
      setSubmitStatus({
        type: 'error',
        message: 'Unable to connect to server. Please check your connection and try again.'
      })
      toast.error('Network Error', {
        description: 'Unable to connect to server. Please check your connection and try again.',
        duration: 5000,
      })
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
              <Globe className="w-5 h-5" />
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
                      <Input placeholder='Acme Corporation' className="h-11" {...field} />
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
                      <Input placeholder='+1 (555) 123-4567' type='tel' className="h-11" {...field} />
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
                  <FormLabel>Choose Your Subdomain *</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <div className="flex w-full">
                        <Input 
                          placeholder='your-company' 
                          className="rounded-r-none border-r-0 h-11 flex-1"
                          {...field}
                          onChange={(e) => {
                            const value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')
                            field.onChange(value)
                            if (value.length >= 3) {
                              checkSubdomainAvailability(value)
                            } else {
                              setSubdomainAvailable(null)
                            }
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
                  
                  {/* Status messages - only show when there's a value */}
                  <div className="space-y-2">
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
                      Must be at least 7 characters long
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
              disabled={isLoading || subdomainAvailable === false} 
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