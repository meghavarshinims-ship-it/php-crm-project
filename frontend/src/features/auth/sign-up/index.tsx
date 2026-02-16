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
import { useEffect, useState } from 'react'

import { Helmet } from 'react-helmet-async'
import { CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePageTitle } from '@/hooks/usePageTitle'

const SetupStep = ({
  title,
  description,
  status
}: {
  title: string;
  description: string;
  status: 'completed' | 'loading' | 'pending'
}) => {
  return (
    <div className={cn(
      "flex items-center gap-4 p-5 rounded-2xl border transition-all duration-500",
      status === 'completed' && "bg-[#F6FEF9] border-[#D1FADF] shadow-sm",
      status === 'loading' && "bg-white border-[#D1E0FF] shadow-[0_4px_12px_rgba(41,112,255,0.08)] ring-1 ring-[#D1E0FF]/50 scale-[1.02] z-10",
      status === 'pending' && "bg-transparent border-[#EAECF0] opacity-50"
    )}>
      <div className="flex-shrink-0">
        {status === 'completed' && (
          <div className="bg-[#12B76A] p-1.5 rounded-full shadow-sm">
            <CheckCircle2 className="h-4 w-4 text-white" />
          </div>
        )}
        {status === 'loading' && (
          <div className="p-1">
            <div className="h-6 w-6 border-[3px] border-[#2970FF] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        {status === 'pending' && (
          <div className="p-1">
            <div className="h-6 w-6 border-2 border-[#D0D5DD] rounded-full" />
          </div>
        )}
      </div>
      <div className="flex-grow">
        <h3 className={cn(
          "text-sm font-bold transition-colors duration-300",
          status === 'completed' && "text-[#00a05d]",
          status === 'loading' && "text-[#2970FF]",
          status === 'pending' && "text-[#344054]"
        )}>
          {title}
        </h3>
        <p className={cn(
          "text-xs mt-0.5 transition-colors duration-300",
          status === 'completed' && "text-[#12B76A]",
          status === 'loading' && "text-[#2970FF] opacity-90",
          status === 'pending' && "text-[#667085]"
        )}>
          {description}
        </p>
      </div>
    </div>
  )
}

export default function SignUp() {
  const { identifier } = useParams({ strict: false })
  const signInLink = identifier ? `/${identifier}/sign-in` : '/sign-in'
  const { isAuthenticated } = useAuth()
  const { company } = useAuth()
  const router = useRouter()
  const [isSetupLoading, setIsSetupLoading] = useState(false)
  const [isSetupSuccess, setIsSetupSuccess] = useState(false)
  const [setupProgress, setSetupProgress] = useState(0)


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

  usePageTitle('Create Account', 'Arches CRM')
  return (
    <AuthLayout>
      <Helmet>
        <meta name="description" content="Create your Arches CRM workspace and start managing leads, clients, and workflows in minutes." />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://app.archescrm.com/sign-up" />

        <meta property="og:title" content="Create Account – Arches CRM" />
        <meta property="og:url" content="https://app.archescrm.com/sign-up" />
        <meta property="og:image" content="https://app.archescrm.com/images/logo-img.png" />
      </Helmet>
      <div className="w-full max-w-[700px] mx-auto my-auto">
        <div className={cn(isSetupLoading || isSetupSuccess ? 'block' : 'hidden')}>
          <div className="flex flex-col items-center justify-center min-h-[500px] py-3 px-0 space-y-10 animate-in fade-in zoom-in duration-500">
            {/* Header */}
            <div className="flex flex-col items-center space-y-4 w-full max-w-[480px] mb-4">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold tracking-tight text-[#101828] leading-tight">Setting up your workspace</h2>
                <p className="text-[#475467] text-xs leading-relaxed max-w-[400px] mx-auto">
                  Hang tight! We're preparing your personalized CRM environment. This usually takes about 60-120 seconds.
                </p>
              </div>
            </div>

            {/* Steps Container */}
            <div className="w-full max-w-[480px] space-y-3">
              <SetupStep
                title="Company profile created"
                description="Successfully initialized Arches CRM instance."
                status={setupProgress >= 25 ? 'completed' : setupProgress > 0 ? 'loading' : 'pending'}
              />
              <SetupStep
                title="Configuring analytics dashboard"
                description="Mapping data visualization components..."
                status={setupProgress >= 50 ? 'completed' : setupProgress >= 25 ? 'loading' : 'pending'}
              />
              <SetupStep
                title="Integrating communication tools"
                description="Waiting for system handshake..."
                status={setupProgress >= 75 ? 'completed' : setupProgress >= 50 ? 'loading' : 'pending'}
              />
              <SetupStep
                title="Final security audit"
                description="Encryption protocols and access controls."
                status={setupProgress >= 95 ? 'completed' : setupProgress >= 75 ? 'loading' : 'pending'}
              />
            </div>

            {/* Progress Bar Area */}
            <div className="w-full max-w-[480px] space-y-3 mb-4">
              <div className="flex justify-between items-end">
                <span className="text-[15px] font-semibold text-[#344054]">Overall Progress</span>
                <span className="text-[15px] font-bold text-[#2970FF]">{setupProgress}%</span>
              </div>
              <div className="relative w-full h-2.5 bg-[#E4E7EB] rounded-full overflow-hidden">
                <div
                  className="absolute top-0 left-0 h-full bg-[#2970FF] transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(41,112,255,0.4)]"
                  style={{ width: `${setupProgress}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className={cn(isSetupLoading || isSetupSuccess ? 'hidden' : 'block')}>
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
              <SignUpForm
                className="space-y-6"
                onLoadingChange={setIsSetupLoading}
                onSuccessChange={setIsSetupSuccess}
                onProgressChange={setSetupProgress}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </AuthLayout>
  )
}
