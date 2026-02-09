import { Link, useParams, useRouter } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  // CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import AuthLayout from '../auth-layout'
import { SignUpForm } from './components/sign-up-form'
import { useAuth } from '@/context/AuthContext'
import { useEffect } from 'react'

import { Helmet } from 'react-helmet-async'

export default function SignUp() {
  const { identifier } = useParams({ strict: false })
  const signInLink = identifier ? `/${identifier}/sign-in` : '/sign-in'
  const { isAuthenticated } = useAuth()
  const { company } = useAuth()
  const router = useRouter()


  useEffect(() => {
    if (isAuthenticated) {
      router.navigate({ to: `/${!identifier ? company?.identifier : identifier}/`, replace: true })
    }
  }, [isAuthenticated, router, identifier])

  if (isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 text-sm">Loading...</p>
        </div>
      </div>
    );
  }


  return (
    <AuthLayout>
      <Helmet>
        <title>Create Account – Arches CRM</title>
        <meta name="description" content="Create your Arches CRM workspace and start managing leads, clients, and workflows in minutes." />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://app.archescrm.com/sign-up" />

        <meta property="og:title" content="Create Account – Arches CRM" />
        <meta property="og:url" content="https://app.archescrm.com/sign-up" />
        <meta property="og:image" content="https://app.archescrm.com/images/logo-img.png" />
      </Helmet>
      <div className="w-full max-w-[700px] mx-auto my-auto">
        <Card className='gap-4 shadow-none border-0 px-0 py-0 2xl:gap-10'>
          <CardHeader className="px-0">
            <CardTitle className='text-[24px] lg:text-[28px] font-bold tracking-tight text-[#444CE7] leading-[38px]'>
              Create Your Company Account
            </CardTitle>
            <CardDescription className="mt-1 text-[14px] lg:text-[14px] text-[#000000] mb-2">
              Get started with your personalized CRM platform in minutes
              <br />

              <p className="text-muted-foreground mt-1 text-[13px] lg:text-[13px]">
                Already have an account?{' '}
                <Link
                  to={signInLink as any}
                  className='hover:text-primary underline underline-offset-4 font-medium'
                >
                  Sign In
                </Link>
              </p>

            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 ">
            <SignUpForm className="space-y-6" />
          </CardContent>
          {/* <CardFooter className="pt-0 pb-2">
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
          </CardFooter> */}
        </Card>
      </div>
    </AuthLayout>
  )
}
