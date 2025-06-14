// src/components/UserAuthForm.tsx - Cleaned and improved
import { HTMLAttributes, useState, useEffect } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuth } from '@/context/AuthContext'
import { Link, useRouter } from '@tanstack/react-router'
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
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Loader2, AlertCircle } from 'lucide-react'
import { handleApiError } from '@/lib/api'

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

export function UserAuthForm({ className, ...props }: UserAuthFormProps) {
  const [loginError, setLoginError] = useState<string | null>(null)
  const { login, isAuthenticated } = useAuth()
  const router = useRouter()

  // Immediate redirect when authentication state changes
  useEffect(() => {
    if (isAuthenticated) {
      console.log('User authenticated, redirecting to dashboard...')
      router.navigate({ to: '/', replace: true })
    }
  }, [isAuthenticated, router])

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const isLoading = form.formState.isSubmitting

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setLoginError(null)

    try {
      await login(data.email, data.password)

      toast.success('Login successful!', {
        description: 'Redirecting to dashboard...',
        duration: 2000,
      })

      form.reset()
      
      // Force immediate redirect
      setTimeout(() => {
        router.navigate({ to: '/', replace: true })
      }, 100)
        
    } catch (error: any) {
      const errorMessage = handleApiError(error)
      setLoginError(errorMessage)
      
      if (error.response) {
        const status = error.response.status
        const data = error.response.data
        
        switch (status) {
          case 401:
            if (data.message === 'Account is inactive') {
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
            break
          case 419:
            toast.error('Session Expired', {
              description: 'Please refresh the page and try again.',
              duration: 5000,
            })
            break
          case 422:
            toast.error('Validation Error', {
              description: data.message || 'Please check your input and try again.',
              duration: 5000,
            })
            break
          case 500:
            toast.error('Server Error', {
              description: 'Server error. Please try again later.',
              duration: 5000,
            })
            break
          default:
            toast.error('Login Failed', {
              description: errorMessage,
              duration: 5000,
            })
        }
      } else {
        toast.error('Network Error', {
          description: errorMessage,
          duration: 5000,
        })
      }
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
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{loginError}</AlertDescription>
          </Alert>
        )}

        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input 
                  placeholder='name@example.com' 
                  type='email'
                  className="h-11"
                  disabled={isLoading}
                  autoComplete="email"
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
              <FormLabel>Password</FormLabel>
              <FormControl>
                <PasswordInput 
                  placeholder='••••••••' 
                  className="h-11"
                  disabled={isLoading}
                  autoComplete="current-password"
                  {...field} 
                />
              </FormControl>
              <FormMessage />
              <Link
                to='/forgot-password'
                className='text-muted-foreground absolute -top-0.5 right-0 text-sm font-medium hover:text-primary transition-colors'
              >
                Forgot password?
              </Link>
            </FormItem>
          )}
        />
        
        <Button 
          className='mt-4 h-11 w-full' 
          disabled={isLoading}
          type='submit'
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            'Sign In'
          )}
        </Button>
      </form>
    </Form>
  )
}