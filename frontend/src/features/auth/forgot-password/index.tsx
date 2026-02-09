import { useParams, Link } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import AuthLayout from '../auth-layout'
import { ForgotPasswordForm } from './components/forgot-password-form'


import { Helmet } from 'react-helmet-async'

export default function ForgotPassword() {
  const { identifier } = useParams({ strict: false })


  return (
    <AuthLayout>
      <Helmet>
        <title>Reset Password – Arches CRM</title>
        <meta name="description" content="Reset your Arches CRM password securely." />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="canonical" href="https://app.archescrm.com/forgot-password" />
      </Helmet>
      <div className='w-full max-w-[400px] 2xl:max-w-[500px] mx-auto my-auto'>
        <Card className='gap-8 shadow-none border-0 my-auto bg-transparent'>
          <CardHeader className='px-0'>
            <CardTitle className='text-[24px] lg:text-[32px] font-bold tracking-tight text-[#444CE7] leading-[38px] max-w-[400px]'>
              Forgot Password
            </CardTitle>
            <CardDescription className='mt-1 text-[14px] lg:text-[16px] text-[#000000]'>
              Enter your registered email and <br /> we will send you a link to
              reset your password.
            </CardDescription>
          </CardHeader>
          <CardContent className='px-0'>
            <ForgotPasswordForm />
          </CardContent>
          <CardFooter className='px-0'>
            <p className='text-muted-foreground text-center text-sm hidden'>
              Don't have an account?{' '}
              <Link
                to={`/${identifier}/sign-up` as any}
                className='hover:text-primary underline underline-offset-4'
              >
                Sign up
              </Link>
              .
            </p>
          </CardFooter>
        </Card>
      </div>
    </AuthLayout>
  )
}
