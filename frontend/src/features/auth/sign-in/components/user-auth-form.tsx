import { HTMLAttributes, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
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
import { Loader2, AlertCircle } from 'lucide-react'

type UserAuthFormProps = HTMLAttributes<HTMLFormElement>

const formSchema = z.object({
  email: z
    .string()
    .min(1, { message: 'Please enter your email' })
    .email({ message: 'Invalid email address' }),
  password: z
    .string()
    .min(1, { message: 'Please enter your password' })
    .min(7, { message: 'Password must be at least 7 characters long' }),
})

// API Configuration
const API_BASE_URL = 'http://localhost/hexagonitsolutions/crm/backend/public/api'

interface LoginResponse {
  success: boolean
  message: string
  data?: {
    user: {
      id: number
      name: string
      email: string
      role: string
      permissions: string[]
    }
    company: {
      id: number
      name: string
      subdomain: string
      subdomain_url: string
    }
    token: string
  }
  error?: string
}

// Auth utility functions
const authUtils = {
  setToken: (token: string) => {
    localStorage.setItem('auth_token', token)
  },
  
  setUser: (user: any) => {
    localStorage.setItem('user_data', JSON.stringify(user))
  },
  
  setCompany: (company: any) => {
    localStorage.setItem('company_data', JSON.stringify(company))
  },
  
  getToken: () => {
    return localStorage.getItem('auth_token')
  },
  
  getUser: () => {
    const userData = localStorage.getItem('user_data')
    return userData ? JSON.parse(userData) : null
  },
  
  getCompany: () => {
    const companyData = localStorage.getItem('company_data')
    return companyData ? JSON.parse(companyData) : null
  },
  
  clearAuth: () => {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_data')
    localStorage.removeItem('company_data')
  },
  
  isAuthenticated: () => {
    return !!localStorage.getItem('auth_token')
  }
}

export function UserAuthForm({ className, ...props }: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)
  const navigate = useNavigate()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)
    setLoginError(null)

    try {
      const response = await fetch(`${API_BASE_URL}/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
        }),
      })

      const result: LoginResponse = await response.json()

      if (response.ok && result.success) {
        // Store authentication data
        authUtils.setToken(result.data!.token)
        authUtils.setUser(result.data!.user)
        authUtils.setCompany(result.data!.company)

        // Show success message
        toast.success('Login successful!', {
          description: `Welcome back, ${result.data!.user.name}!`,
          duration: 3000,
        })

        // Reset form
        form.reset()

        // Redirect to dashboard or home page
        navigate({ to: '/dashboard' })
        // Alternative: window.location.href = '/dashboard'
        
      } else {
        // Handle login errors
        const errorMessage = result.message || 'Login failed. Please try again.'
        setLoginError(errorMessage)
        
        if (response.status === 401) {
          if (result.message === 'Account is inactive') {
            toast.error('Account Inactive', {
              description: 'Your account has been deactivated. Please contact support.',
              duration: 5000,
            })
          } else {
            toast.error('Invalid Credentials', {
              description: 'Please check your email and password and try again.',
              duration: 5000,
            })
          }
        } else {
          toast.error('Login Failed', {
            description: errorMessage,
            duration: 5000,
          })
        }
      }
    } catch (error) {
      console.error('Login error:', error)
      const errorMessage = 'Unable to connect to server. Please check your connection and try again.'
      setLoginError(errorMessage)
      
      toast.error('Network Error', {
        description: errorMessage,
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
        className={cn('grid gap-4', className)}
        {...props}
      >
        {/* Error Message Display */}
        {loginError && (
          <div className="flex items-center gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{loginError}</span>
          </div>
        )}

        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email *</FormLabel>
              <FormControl>
                <Input 
                  placeholder='name@example.com' 
                  type='email'
                  className="h-11"
                  disabled={isLoading}
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem className='relative'>
              <FormLabel>Password *</FormLabel>
              <FormControl>
                <PasswordInput 
                  placeholder='********' 
                  className="h-11"
                  disabled={isLoading}
                  {...field} 
                />
              </FormControl>
              <FormMessage />
              <Link
                to='/forgot-password'
                className='text-muted-foreground absolute -top-0.5 right-0 text-sm font-medium hover:opacity-75'
              >
                Forgot password?
              </Link>
            </FormItem>
          )}
        />
        
        <Button 
          className='mt-4 h-11' 
          disabled={isLoading}
          type='submit'
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing In...
            </>
          ) : (
            'Sign In'
          )}
        </Button>
      </form>
    </Form>
  )
}

// Export auth utilities for use in other components
export { authUtils }