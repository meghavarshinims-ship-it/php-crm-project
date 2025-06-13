import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import AuthLayout from '../auth-layout'
import { UserAuthForm } from './components/user-auth-form'
import { Link } from '@tanstack/react-router'

export default function SignIn() {
  return (
    <AuthLayout>
      <div className="w-full max-w-6xl mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold tracking-tight">Welcome Back</h2>
          <p className="text-muted-foreground mt-2">
            Enter your credentials to access your CRM platform
          </p>
          <p className="text-muted-foreground mt-1">
            Don't have an account?{' '}
            <Link
              to='/sign-up'
              className='hover:text-primary underline underline-offset-4 font-medium'
            >
              Create Account
            </Link>
          </p>
        </div>

        <Card className='border-0 shadow-none bg-transparent'>
          <CardContent className="p-0">
            <div className="max-w-md mx-auto">
              <div className="bg-card border rounded-lg p-6 shadow-lg">
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold tracking-tight">Sign In</h3>
                  {/* <p className="text-muted-foreground mt-2">
                    Enter your email and password below to log into your account
                  </p> */}
                </div>
                <UserAuthForm />
              </div>
            </div>
          </CardContent>
          <CardFooter className="pt-6 pb-0">
            <p className='text-muted-foreground text-center text-sm w-full'>
              By signing in, you agree to our{' '}
              <a
                href='/terms'
                className='hover:text-primary underline underline-offset-4'
              >
                Terms of Service
              </a>{' '}
              and{' '}
              <a
                href='/privacy'
                className='hover:text-primary underline underline-offset-4'
              >
                Privacy Policy
              </a>
              .
            </p>
          </CardFooter>
        </Card>
      </div>
    </AuthLayout>
  )
}
