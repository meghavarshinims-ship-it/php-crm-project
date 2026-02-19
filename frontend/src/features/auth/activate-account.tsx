import { useEffect, useState, useRef, useCallback } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useAuth } from '@/context/AuthContext'
import AuthLayout from './auth-layout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { Loader2, CheckCircle, XCircle, AlertCircle, CheckCircle2 } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { cn } from '@/lib/utils'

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
      "flex items-center gap-4 p-5 rounded-2xl border transition-all duration-500 text-left",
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

export default function ActivateAccount() {
  const navigate = useNavigate()
  const { loginDirectly } = useAuth()
  
  // Activation State
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'expired'>('loading')
  const [message, setMessage] = useState('Verifying your account...')
  const [data, setData] = useState<any>(null)
  const [companyEmail, setCompanyEmail] = useState<string | null>(null)
  const hasActivated = useRef(false)

  // Workspace Creation State
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false)
  const [progress, setProgress] = useState(0)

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
          setMessage(response.data.message)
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

  const handleResendActivation = async () => {
    if (!companyEmail) return

    try {
      toast.loading('Sending activation email...')
      await api.company.resendActivation(companyEmail, 'expired')
      toast.dismiss()
      toast.success('Activation email sent! Please check your inbox.', { duration: 3000 })
    } catch (error: any) {
        toast.dismiss()
      toast.error(error.response?.data?.message || 'Failed to send email.', { duration: 3000 })
    }
  }

  const handleCreateWorkspace = useCallback(async () => {
    if (!data?.company?.id) {
       navigate({ to: '/sign-in' })
       return
    }

    // Initialize progress UI
    setIsCreatingWorkspace(true)
    setProgress(5)

    // Smooth progress simulation (approx 9s to 95%)
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 95) {
           // Slow creep at end (max 99%)
           return Math.min(prev + 1, 99)
        }
        // Linear progression ~ 10% per second (5% per 500ms)
        return Math.min(prev + 5, 95)
      })
    }, 600)

    try {
      // Actually call the API
      const response = await api.company.createWorkspace({ company_id: data.company.id })
      
      // Complete the progress
      clearInterval(progressInterval)
      setProgress(100)
      
      // Auto-login logic
      if (response.data.success && response.data.data) {
        const { token, user, company } = response.data.data
        loginDirectly(token, user, company)
        toast.success('Workspace created successfully! Logging you in...', { duration: 3000 })
        
        setTimeout(() => {
          navigate({ to: `/${company.identifier}` })
        }, 1500)
      } else {
        toast.success('Workspace created successfully! Please login to your account.', { duration: 3000 })
        setTimeout(() => {
          navigate({ to: '/sign-in' })
        }, 1000)
      }

    } catch (error) {
      clearInterval(progressInterval)
      console.error("Workspace creation failed", error)
      setIsCreatingWorkspace(false) // Revert state so they can try again or see error
      toast.error('Failed to create workspace. Please try again.')
    }
  }, [data, navigate, loginDirectly])

  /* Auto-start workspace setup after success */
  useEffect(() => {
    if (status === 'success' && !isCreatingWorkspace && data?.company?.id) {
       const timer = setTimeout(() => {
           handleCreateWorkspace()
       }, 2000)
       return () => clearTimeout(timer)
    }
  }, [status, isCreatingWorkspace, data, handleCreateWorkspace])

  return (
    <AuthLayout>
      <div className={cn("w-full mx-auto my-auto", isCreatingWorkspace ? "max-w-[700px]" : "max-w-[480px] pt-10")}>
        
        {/* Workspace Creation UI */}
        <div className={cn(isCreatingWorkspace ? 'block' : 'hidden')}>
          <div className="flex flex-col items-center justify-center min-h-[500px] py-3 px-0 space-y-10 animate-in fade-in zoom-in duration-200">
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
                status={progress >= 25 ? 'completed' : progress > 0 ? 'loading' : 'pending'}
              />
              <SetupStep
                title="Configuring analytics dashboard"
                description="Mapping data visualization components..."
                status={progress >= 50 ? 'completed' : progress >= 25 ? 'loading' : 'pending'}
              />
              <SetupStep
                title="Integrating communication tools"
                description="Waiting for system handshake..."
                status={progress >= 75 ? 'completed' : progress >= 50 ? 'loading' : 'pending'}
              />
              <SetupStep
                title="Final security audit"
                description="Encryption protocols and access controls."
                status={progress === 100 ? 'completed' : progress >= 75 ? 'loading' : 'pending'}
              />
            </div>

            {/* Progress Bar Area */}
            <div className="w-full max-w-[480px] space-y-3 mb-4">
              <div className="flex justify-between items-end">
                <span className="text-[15px] font-semibold text-[#344054]">Overall Progress</span>
                <span className="text-[15px] font-bold text-[#2970FF]">{progress}%</span>
              </div>
              <div className="relative w-full h-2.5 bg-[#E4E7EB] rounded-full overflow-hidden">
                <div
                  className="absolute top-0 left-0 h-full bg-[#2970FF] transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(41,112,255,0.4)]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Activation Status UI */}
        <div className={cn(isCreatingWorkspace ? 'hidden' : 'block', "animate-in fade-in zoom-in duration-200")}>
            <Card className="border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white/90 backdrop-blur-sm">
            <CardHeader className="text-center pb-2">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                {status === 'loading' && <Loader2 className="h-8 w-8 animate-spin text-primary" />}
                {status === 'success' && <CheckCircle className="h-8 w-8 text-green-600" />}
                {status === 'error' && <XCircle className="h-8 w-8 text-red-600" />}
                {status === 'expired' && <AlertCircle className="h-8 w-8 text-orange-500" />}
                </div>
                <CardTitle className="text-xl font-bold">
                {status === 'loading' && 'Activating Account'}
                {status === 'success' && 'Account Activated!'}
                {status === 'error' && 'Activation Failed'}
                {status === 'expired' && 'Link Expired'}
                </CardTitle>
                <CardDescription className="text-base mt-2">
                {message}
                </CardDescription>
            </CardHeader>
            <CardContent className="text-center pb-6">
            </CardContent>
            <CardFooter className="flex flex-col gap-3 justify-center pb-8">
                {status === 'success' && (
              <Button 
                className="w-full" 
                size="lg"
                disabled
              >
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Workspace setup started...
              </Button>
            )}

                {status === 'expired' && (
                <Button 
                    variant="default" 
                    className="w-full"
                    onClick={handleResendActivation}
                >
                    Resend Activation Email
                </Button>
                )}
                
                {(status === 'error' || status === 'expired') && (
                <Button 
                variant="outline" 
                className="w-full"
                onClick={() => navigate({ to: '/sign-in' })}
                >
                Back to Login
                </Button>
                )}
            </CardFooter>
            </Card>
        </div>
      </div>
    </AuthLayout>
  )
}
