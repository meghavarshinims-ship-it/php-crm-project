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
import { Link,useParams } from '@tanstack/react-router'
import { isSubdomain } from "@/utils/isSubdomain"

export default function SignIn() {
 const { identifier } = useParams({ strict: false })
 const signUpLink = identifier ? `/${identifier}/sign-up` : '/sign-up'
  return (
    <AuthLayout>
      <div className="w-full max-w-6xl mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold tracking-tight">Welcome Back</h2>
          <p className="text-muted-foreground mt-2">
            Enter your credentials to access your CRM platform
          </p>
           {!isSubdomain() && (
          <p className="text-muted-foreground mt-1">
            Don't have an account?{' '}
            <Link
              to={signUpLink as any}
              className='hover:text-primary underline underline-offset-4 font-medium'
            >
              Create Account
            </Link>
          </p>
          )}
        </div>

        <div className="max-w-md mx-auto">
          <Card className="shadow-lg">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold tracking-tight">
                Sign In
              </CardTitle>
              <CardDescription>
                Enter your email and password below to log into your account
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <UserAuthForm />
            </CardContent>
            <CardFooter className="pt-6 pb-6 flex justify-center">
              <p className='text-muted-foreground text-center text-sm'>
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
      </div>
    </AuthLayout>
  )
}