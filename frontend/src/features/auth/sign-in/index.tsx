import {
  Card,
  CardContent,
  // CardDescription,
  // CardFooter,
  CardHeader,
  // CardTitle,
} from '@/components/ui/card'
import AuthLayout from '../auth-layout'
import { UserAuthForm } from './components/user-auth-form'
import { Link, useParams, useNavigate } from '@tanstack/react-router'
import { useAuth } from '@/context/AuthContext'
import { useEffect, useRef } from 'react'
import { isSubdomain } from "@/utils/isSubdomain"
import { toast } from '@/lib/toast-utils'

import { Helmet } from 'react-helmet-async'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function SignIn() {
  const { identifier } = useParams({ strict: false })
  const signUpLink = identifier ? `/${identifier}/sign-up` : '/sign-up'
  const { verifyMagicSession } = useAuth()
  const navigate = useNavigate()
  const hasProcessedToken = useRef(false)

  useEffect(() => {
    // Prevent duplicate API calls
    if (hasProcessedToken.current) return

    const params = new URLSearchParams(window.location.search)
    const magicToken = params.get('magic_token')
    const tenantId = params.get('tenant_id')
    if (magicToken) {
      hasProcessedToken.current = true
      verifyMagicSession(magicToken, tenantId || undefined)
        .then(() => {
          const identifier = tenantId || localStorage.getItem('tenant_identifier')
          if (identifier) {
            navigate({ to: `/${identifier}/contacts` })
          } else {
            navigate({ to: '/' })
          }
        })
        .catch((_) => {

          toast.error(`Login failed!`, { duration: 3000 })

        })
    }
  }, [verifyMagicSession, navigate])
  usePageTitle("Sign In", "Arches CRM")
  
  return (
    <AuthLayout>
      <Helmet>
        <meta name="description" content="Secure login to your Arches CRM dashboard. Manage leads, customers, and workflows in one place." />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://app.archescrm.com/sign-in" />

        <meta property="og:title" content="Sign In – Arches CRM" />
        <meta property="og:url" content="https://app.archescrm.com/sign-in" />
        <meta property="og:image" content="https://app.archescrm.com/images/logo-img.png" />
      </Helmet>
      <div className="w-full max-w-[400px] 2xl:max-w-[500px] mx-auto my-auto pt-7">
        <div className="mb-4 text-center lg:text-left max-w-full lg:max-w-[1024px] mx-auto">
          <h2 className="text-[24px] lg:text-[28px] font-bold tracking-tight text-[#444CE7] leading-[38px] max-w-[400px]">
            Welcome back to your command center
          </h2>
          <p className="mt-1 text-[16px] lg:text-[16px] text-[#000000] mb-5">
            Sign In & Get Started
          </p>
          {!isSubdomain() && (
            <p className="text-muted-foreground mt-1 text-[14px] lg:text-[16px] hidden">
              Don't have an account?{' '}
              <Link
                to={signUpLink as any}
                className="hover:text-primary underline underline-offset-4 font-medium"
              >
                Create Account
              </Link>
            </p>
          )}
        </div>


        <div className="w-full">
          <Card className="shadow-none border-0 bg-none p-0 gap-0 bg-[#FFFFFF]">
            <CardHeader className="text-center">
              {/* <CardTitle className="text-2xl font-bold tracking-tight">
                Sign In
              </CardTitle>
              <CardDescription>
                Enter your email and password below to log into your account
              </CardDescription> */}
            </CardHeader>
            <CardContent className="pt-0 px-0">
              <UserAuthForm />
            </CardContent>
            {/* <CardFooter className="pt-6 pb-6 flex justify-center">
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
            </CardFooter> */}
          </Card>
        </div>
      </div>
    </AuthLayout>
  )
}