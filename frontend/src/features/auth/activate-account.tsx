import { useEffect, useState, useRef, useCallback } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { cn } from '@/lib/utils'
import { Helmet } from 'react-helmet-async'
import StepSymbol from '@/assets/StepSymbol.svg'
import actionBG from '@/assets/loading.png'
import SiteLogo from '/images/logo-img.png';
// import { useSubdomain } from '@/hooks/useSubdomain';
// import { getDomainLogoBySubdomain } from '@/api/Dashboard';

/**
 * WorkspaceSetup Component
 * Displays a step-by-step setup progress as per design requirements
 */
const WorkspaceSetup = ({ progress }: { progress: number }) => {

  // const [company, setCompany] = useState<any>(null);
  // const subdomain = useSubdomain();

  // useEffect(() => {
  //   const link: any = document.querySelector("link[rel~='icon']");
  //   const fetchData = async () => {
  //     try {
  //       const data = await getDomainLogoBySubdomain(subdomain || '');
  //       if (data?.logo) {
  //         setCompany(data);
  //       } else {
  //         setCompany({ logo: SiteLogo });
  //       }
  //       if (data?.fav_icon) {
  //         link.href = data.fav_icon;
  //       }
  //     } catch (error) {
  //       link.href = SiteLogo;
  //       setCompany({ logo: SiteLogo });
  //     }
  //   };
  //   fetchData();
  // }, [subdomain]);

  const steps = [
    {
      title: 'Setting up your company environment',
      progressingSubtitle: 'Company setup is progressing...',
      completedSubtitle: 'Company setup has been successfully completed',
      range: [0, 25],
    },
    {
      title: 'Configuring data sources & dashboards',
      progressingSubtitle: 'Data sources and dashboards are being configuring',
      completedSubtitle: 'Data sources and dashboards are being configured',
      range: [25, 50],
    },
    {
      title: 'Connecting email & system integrations',
      progressingSubtitle: 'Email and system connections are pending setup',
      completedSubtitle: 'Email and system connections setup has been completed',
      range: [50, 75],
    },
    {
      title: 'Securing data & access controls',
      progressingSubtitle: 'Security configuration is pending',
      completedSubtitle: 'Security configuration has been completed',
      range: [75, 100],
    },
  ]

  return (
    <div className='animate-in fade-in px-5 py-2 space-y-8 duration-700 ease-out'>
      <img src={SiteLogo} alt="Logo" className="w-[150px] sm:w-[200px] mb-4 mx-auto" />
      <div className='space-y-1 text-center'>
        <h2
          className='text-xl sm:text-2xl font-semibold text-slate-900'
          style={{ fontFamily: 'Inter' }}
        >
          Setting up your workspace
        </h2>
        <p className='text-[14px] font-light text-[#64748B]' style={{ fontFamily: 'Inter' }}>
          We’re tailoring the experience for your team
        </p>
      </div>

      <div className='relative space-y-0'>
        {steps.map((step, index) => {
          const isCompleted = progress >= step.range[1]
          const isActive = progress >= step.range[0] && progress < step.range[1]
          const isUpcoming = progress < step.range[0]
          const isLast = index === steps.length - 1

          return (
            <div
              key={index}
              className={cn(
                'flex items-start space-x-5 pb-9 last:pb-0 transition-opacity duration-500 relative',
                isUpcoming ? 'opacity-30' : 'opacity-100'
              )}
            >
              {/* Connector Line */}
              {!isLast && (
                <div
                  className={cn(
                    'absolute left-[12px] top-7 bottom-0 w-[0px] border-l-2',
                    isCompleted ? 'border-blue-600 border-dotted' : 'border-slate-100'
                  )}
                />
              )}

              <div className='relative z-10'>
                {isCompleted ? (
                  <div className='flex h-6 w-6 items-center justify-center rounded-full shadow-lg shadow-blue-200'>
                    <CheckCircle className='h-[32px] w-[32px] text-white hidden' strokeWidth={2.5} />
                    <img src={StepSymbol} alt="Step Symbol" className='h-6 w-6' />
                  </div>
                ) : isActive ? (
                  <div className='relative flex h-6 w-6 items-center justify-center'>
                    <div className='absolute inset-0 rounded-full border-[1.5px] border-blue-600 opacity-20' />
                    <div className='absolute inset-0 rounded-full border-[1.5px] border-blue-600' />
                    <div className='h-4 w-4 animate-spin rounded-full border-[2.5px] border-blue-600 border-t-transparent' />
                  </div>
                ) : (
                  <div className='flex h-8 w-8 items-center justify-center rounded-full border border-slate-100 bg-slate-50'>
                    <div className='h-2 w-2 rounded-full bg-slate-200' />
                  </div>
                )}
              </div>

              <div className='flex flex-col space-y-0.5'>
                <span
                  className={cn(
                    'text-[14px] font-semibold transition-colors duration-500',
                    isCompleted || isActive ? 'text-slate-900' : 'text-slate-400'
                  )}
                  style={{ fontFamily: 'Inter' }}
                >
                  {step.title}
                </span>
                <span
                  className={cn(
                    'text-xs font-medium transition-colors duration-500',
                    isCompleted ? 'text-[#64748B]' : isActive ? 'text-blue-600' : 'text-slate-300'
                  )}
                  style={{ fontFamily: 'Inter' }}
                >
                  {isCompleted ? step.completedSubtitle : step.progressingSubtitle}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div className='flex flex-col items-center space-y-4 pt-4'>
        <p
          className='text-center text-[15px] font-bold text-blue-600'
          style={{ fontFamily: 'Inter' }}
        >
          In Progress...
        </p>
        <div className='relative h-12 w-full overflow-hidden rounded-lg bg-slate-100'>
          <div
            className='h-full bg-blue-600 transition-all duration-300 ease-out flex items-center justify-center'
            style={{ width: `${progress}%` }}
          >
            <span
              className='text-white text-lg font-bold'
              style={{ fontFamily: 'Inter' }}
            >
              {Math.round(progress)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}


export default function ActivateAccount() {
  const navigate = useNavigate()
  const { loginDirectly } = useAuth()

  // Account activation status
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'expired' | 'fully_activated'>('loading')
  const [message, setMessage] = useState('Verifying your account link...')
  const [data, setData] = useState<any>(null)
  const [companyEmail, setCompanyEmail] = useState<string | null>(null)
  const hasActivated = useRef(false)

  // Workspace setup progress state
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false)
  const [progress, setProgress] = useState(0)

  /**
   * Handle Token Verification on Mount
   */
  useEffect(() => {
    if (hasActivated.current) return

    const params = new URLSearchParams(window.location.search)
    const token = params.get('token')

    if (!token) {
      setStatus('error')
      setMessage('Invalid activation link. Token is missing.')
      return
    }

    hasActivated.current = true

    const verifyToken = async (token: string) => {
      try {
        const response = await api.company.activateAccount(token)
        if (response.data.success) {
          setStatus('success')
          setMessage(response.data.message || 'Your account has been successfully verified.')
          setData(response.data.data)
        } else {
          setStatus('error')
          setMessage(response.data.message || 'Activation failed.')
        }
      } catch (error: any) {
        console.error('Activation error:', error)
        const errorData = error.response?.data
        if (error.response?.status === 410 || errorData?.error_code === 'TOKEN_EXPIRED') {
          setStatus('expired')
          setMessage(errorData?.message || 'This activation link has expired.')
          setCompanyEmail(errorData?.data?.company_email)
        } else {
          setStatus('error')
          setMessage(errorData?.message || 'Failed to activate account. Please try again.')
        }
      }
    }
    verifyToken(token)
  }, [])

  /**
   * Resend activation email logic
   */
  const handleResendActivation = async () => {
    if (!companyEmail) return
    try {
      toast.loading('Sending a new activation link...')
      await api.company.resendActivation(companyEmail, 'expired')
      toast.dismiss()
      toast.success('A new activation email has been sent to your inbox.', { duration: 3000 })
    } catch (error: any) {
      toast.dismiss()
      toast.error(error.response?.data?.message || 'Failed to send email.', { duration: 3000 })
    }
  }

  /**
   * Handle Workspace Creation UI and Logic
   */
  const handleCreateWorkspace = useCallback(async () => {
    if (!data?.company?.id) {
      navigate({ to: '/sign-in' })
      return
    }

    setIsCreatingWorkspace(true)
    setProgress(0)

    // Slow and smooth increment towards 95%
    const animationInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 95) {
          return 95 // Hold at 95% until API finishes
        }
        // Small random increments for a natural progress feel (Approx 45-50 seconds to reach 95%)
        const step = Math.random() * 0.2 + 0.2
        return Math.min(prev + step, 95)
      })
    }, 150)

    try {
      // Trigger API call
      const response = await api.company.createWorkspace({ company_id: data.company.id })

      // API call completed successfully
      clearInterval(animationInterval)

      // Gradually increase from 96 to 100 after API is done
      // This ensures the user sees the final steps and total time is approx 50-55s
      for (let p = 96; p <= 100; p++) {
        await new Promise(resolve => setTimeout(resolve, 1000))
        setProgress(p)
      }

      // Small delay at 100% for visual confirmation
      await new Promise(resolve => setTimeout(resolve, 500))

      if (response.data.success && response.data.data) {
        const { token, user, company } = response.data.data
        loginDirectly(token, user, company)
        setMessage('Please wait a few moments. Redirecting to your dashboard…')
        setIsCreatingWorkspace(false)
        setStatus('fully_activated')

        setTimeout(() => {
          navigate({ to: `/${company.identifier}` })
        }, 800)
      } else {
        toast.success('Account setup complete! Please log in.', { duration: 3000 })
        setTimeout(() => {
          navigate({ to: '/sign-in' })
        }, 800)
      }

    } catch (error) {
      clearInterval(animationInterval)
      console.error("Workspace creation failed", error)
      setIsCreatingWorkspace(false)
      toast.error('Encountered an error during setup. Please try refreshing or contact support.', { duration: 3000 })
    }
  }, [data, navigate, loginDirectly])

  /**
   * Auto-start workspace setup 2 seconds after activation success
   */
  useEffect(() => {
    if (status === 'success' && !isCreatingWorkspace && data?.company?.id) {
      const timer = setTimeout(() => {
        handleCreateWorkspace()
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [status, isCreatingWorkspace, data, handleCreateWorkspace])

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-6 sm:p-8 overflow-hidden font-sans">
      <Helmet>
        <title>Account Activation | Arches CRM</title>
      </Helmet>

      {/* Full Screen Background Image */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat transition-opacity duration-1000"
        style={{ backgroundImage: `url(${actionBG})` }}
      />

      {/* Dark Overlay for depth and text readability */}
      <div className="absolute inset-0 z-[1] bg-slate-900/20 backdrop-blur-[1px]" />

      {/* Main Container Card */}
      <Card className="relative z-10 w-full max-w-md bg-white rounded-xl shadow-[0_32px_64px_-12px_rgba(0,0,0,0.25)] border-none overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-700 ease-out py-4">
        <CardContent className='p-2'>
          {isCreatingWorkspace ? (
            /* Workspace Creation UI with Step Progress */
            <WorkspaceSetup progress={progress} />
          ) : (
            /* Initial Status UI */
            <div className='flex flex-col items-center space-y-5 py-4 text-center'>
              <div className='relative'>
                <div
                  className={cn(
                    'flex h-24 w-24 items-center justify-center transition-all duration-500 rounded-3xl',
                    status === 'loading' && 'bg-blue-50 text-blue-600',
                    (status === 'success' || status === 'fully_activated') &&
                    'bg-green-50 text-green-500',
                    status === 'error' && 'bg-red-50 text-red-500',
                    status === 'expired' && 'bg-orange-50 text-orange-500'
                  )}
                >
                  {status === 'loading' && <Loader2 className='h-12 w-12 animate-spin' />}
                  {(status === 'success' || status === 'fully_activated') && (
                    <CheckCircle className='h-12 w-12' />
                  )}
                  {status === 'error' && <XCircle className='h-12 w-12' />}
                  {status === 'expired' && <AlertCircle className='h-12 w-12' />}
                </div>
                {status === 'loading' && (
                  <div className='absolute -bottom-1 -right-1 hidden h-8 w-8 items-center justify-center rounded-full border-4 border-white bg-blue-600'>
                    <div className='h-3 w-3 animate-pulse rounded-full bg-white' />
                  </div>
                )}
              </div>

              <div className='space-y-3'>
                <h2
                  className='text-3xl font-extrabold tracking-tight text-slate-900'
                  style={{ fontFamily: 'Inter' }}
                >
                  {status === 'loading' && 'Activating...'}
                  {status === 'success' && 'Verified!'}
                  {status === 'fully_activated' && 'Account Activated'}
                  {status === 'error' && 'Failed'}
                  {status === 'expired' && 'Expired'}
                </h2>
                <p
                  className='text-base font-medium leading-relaxed text-slate-500'
                  style={{ fontFamily: 'Inter' }}
                >
                  {message}
                </p>
              </div>

              <div className='w-full pt-4'>
                {status === 'success' && (
                  <div className='animate-in fade-in flex flex-col items-center space-y-5 duration-500'>
                    <div className='h-0.5 w-12 overflow-hidden rounded-full bg-slate-200'>
                      <div className='h-full w-1/2 animate-[shimmer_2s_infinite] bg-blue-600' />
                    </div>
                    <p
                      className='text-xs font-bold tracking-widest text-slate-400'
                      style={{ fontFamily: 'Inter' }}
                    >
                      Initializing Environment
                    </p>
                  </div>
                )}

                {status === 'expired' && (
                  <Button
                    onClick={handleResendActivation}
                    className='h-14 w-full rounded-2xl bg-blue-600 text-base font-bold text-white shadow-lg shadow-blue-200 transition-all hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl'
                  >
                    Resend Activation Email
                  </Button>
                )}

                {(status === 'error' || status === 'expired') && (
                  <Button
                    variant='outline'
                    onClick={() => navigate({ to: '/sign-in' })}
                    className='h-12 w-auto rounded-xl font-bold text-gray-800 hover:bg-slate-50'
                    style={{ fontFamily: 'Inter' }}
                  >
                    Back to Login
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Visual background accents */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full" />
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  )
}
