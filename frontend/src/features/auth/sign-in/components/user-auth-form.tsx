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
import { toast } from '@/lib/toast-utils'
import { Loader2, AlertCircle } from 'lucide-react'
import { handleApiError } from '@/lib/api'
import { Checkbox } from '@/components/ui/checkbox'

type UserAuthFormProps = HTMLAttributes<HTMLFormElement>

const formSchema = z.object({
  email: z
    .string()
    .trim() // ✅ This removes leading & trailing spaces
    .min(1, { message: 'Please enter your email or username' }),
  password: z
    .string()
    .min(1, { message: 'Please enter your password' })
    .min(8, { message: 'Password must be at least 8 characters long' }),
  remember_me: z.boolean().default(false).optional(),
})

export function UserAuthForm({ className, ...props }: UserAuthFormProps) {
  const [loginError, setLoginError] = useState<string | null>(null)
  const { login, isAuthenticated, company, user } = useAuth()
  const router = useRouter()

  // Redirect after successful authentication using company identifier from API
  useEffect(() => {
    if (isAuthenticated && company?.identifier && !loginError) {
      if (user?.is_master_admin || company?.crm_type === 'admin') {
        // ✅ Redirect to admin company page
        router.navigate({ to: `/${company.identifier}/company`, replace: true })
      } else {
        // ✅ Normal redirect for regular company
        router.navigate({ to: `/${company.identifier}/`, replace: true })
      }
    }
  }, [isAuthenticated, company, router, loginError])

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: localStorage.getItem('remembered_email') || '',
      password: localStorage.getItem('remembered_password') || '',
      remember_me: !!localStorage.getItem('remembered_email'),
    },
  })

  const isLoading = form.formState.isSubmitting

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setLoginError(null)
    // console.log('Login Params:', data);

    const email = data.email.trim()
    const password = data.password

    try {
      await login(email, password, data.remember_me)
      //await login(data.email, data.password, data.remember_me)

      if (data.remember_me) {
        localStorage.setItem('remembered_email', data.email)
        localStorage.setItem('remembered_password', data.password)
      } else {
        localStorage.removeItem('remembered_email')
        localStorage.removeItem('remembered_password')
      }

      toast.success('Login successful!', {
        description: 'Redirecting to dashboard...',
        duration: 2000,
      })

      form.reset()

      // Note: Redirect will happen automatically via useEffect when company data is available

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
            } else if (data.message === 'No account found with this email address') {
              toast.error('Account Not Found', {
                description: 'No account found with this email address. Please check your email or contact support.',
                duration: 5000,
              })
            } else {
              toast.error('Invalid Credentials', {
                description: 'Please check your email/username and password and try again.',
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
              <FormLabel>Email/Username</FormLabel>
              <FormControl>
                <Input
                  placeholder='Enter Email or Username'
                  type='text'
                  className="h-[40px] w-full border focus-visible:border-[#444CE7] focus-visible:ring-4 focus-visible:ring-[#EEF0FE] transition-colors rounded-md"
                  disabled={isLoading}
                  autoComplete="email"
                  {...field}
                  autoFocus
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='password'
          render={({ field, fieldState }) => (
            <FormItem className='relative'>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <PasswordInput
                  placeholder='Enter Password'
                  disabled={isLoading}
                  autoComplete="current-password"
                  {...field}
                  error={!!fieldState.error}
                />
              </FormControl>
              <FormMessage />
              <Link
                to={`/forgot-password` as any}
                className='text-[#444CE7] text-right text-sm font-medium hover:text-black transition-colors underline'
              >
                <span>Forgot password?</span>
              </Link>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="remember_me"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center space-x-1 space-y-0">
              <FormControl>
                <Checkbox
                  id="remember"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none"
                />
              </FormControl>
              <FormLabel htmlFor="remember" className="font-medium text-sm text-[#000000] cursor-pointer m-0 p-0">
                Remember me
              </FormLabel>
            </FormItem>
          )}
        />

        <Button
          className='mt-4 h-11 w-full bg-[#444CE7]'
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