import { Link,useParams } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import AuthLayout from '../auth-layout'
import { SignUpForm } from './components/sign-up-form'
import { isSubdomain } from "@/utils/isSubdomain"

export default function SignUp() {
  const { identifier } = useParams({ strict: false })
  const signInLink = identifier ? `/${identifier}/sign-in` : '/sign-in'
  
  return (
    <AuthLayout>
      <div className="w-full max-w-6xl mx-auto px-0">
        <Card className='gap-4 shadow-none border-0'>
          <CardHeader className="pb-2 px-0">
            <CardTitle className='text-[24px] lg:text-[28px] font-bold tracking-tight text-[#444CE7] leading-[38px]'>
              Create Your Company Account
            </CardTitle>
            <CardDescription className="mt-1 text-[16px] lg:text-[16px] text-[#000000] mb-2">
              Get started with your personalized CRM platform in minutes
              <br />
               {isSubdomain() && (
              <span className="mt-2 inline-block">
                Already have an account?{' '}
                <Link
                  to={signInLink as any}
                  className='hover:text-primary underline underline-offset-4 font-medium'
                >
                  Sign In
                </Link>
              </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 pb-6 ">
            <SignUpForm className="space-y-6" />
          </CardContent>
          <CardFooter className="pt-0 pb-2">
            <p className='text-muted-foreground text-center text-sm w-full'>
              By creating an account, you agree to our{' '}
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
