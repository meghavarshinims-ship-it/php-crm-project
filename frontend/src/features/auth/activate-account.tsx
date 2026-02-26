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

/**
 * CircularProgress Component
 * Creates an animated bricks loader with percentage and status message
 */
const CircularProgress = ({ progress, message }: { progress: number; message: string }) => {
  return (
    <div className="flex flex-col items-center justify-center space-y-8 py-6 animate-in fade-in zoom-in duration-500">
      <div className="relative flex items-center justify-center">
        {/* Animated Bricks SVG based on loading.io design */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid"
          width="140"
          height="140"
          className="drop-shadow-xl"
          style={{ shapeRendering: 'auto', display: 'block', background: 'transparent' }}
        >
          <style>{`
            .brick {
              animation: brick-rotate 2s infinite cubic-bezier(0.4, 0, 0.2, 1);
            }
            @keyframes brick-rotate {
              0%, 18% { transform: translate(15px, 15px); }
              25%, 43% { transform: translate(55px, 15px); }
              50%, 68% { transform: translate(55px, 55px); }
              75%, 93% { transform: translate(15px, 55px); }
              100% { transform: translate(15px, 15px); }
            }
          `}</style>

          {/* Brick TR (Initially at TR, so delay of 1/4 cycle) */}
          <rect
            className="brick"
            ry="3"
            rx="3"
            height="28"
            width="28"
            fill="#4ca3ff"
            style={{ animationDelay: '-0.5s' }}
          />
          {/* Brick TL (Initially at TL, delay 0) */}
          <rect
            className="brick"
            ry="3"
            rx="3"
            height="28"
            width="28"
            fill="#444ce7"
            style={{ animationDelay: '0s' }}
          />
          {/* Brick BL (Initially at BL, delay 3/4 cycle) */}
          <rect
            className="brick"
            ry="3"
            rx="3"
            height="28"
            width="28"
            fill="#3538cd"
            style={{ animationDelay: '-1.5s' }}
          />
        </svg>

        {/* Center Percentage Display */}
        <div className="absolute flex flex-col items-center text-center select-none pointer-events-none hidden">
          <div className="flex items-baseline">
            <span className="text-4xl font-extrabold text-[#444ce7]" style={{ fontFamily: "Funnel Display" }}>
              {Math.round(progress)}
            </span>
            <span className="text-xl font-bold text-[#4ca3ff] ml-0.5" style={{ fontFamily: "Funnel Display" }}>
              %
            </span>
          </div>
        </div>
      </div>

      {/* Progress Info and Title */}
      <div className="flex flex-col items-center space-y-4">
        <div className="flex flex-col items-center">
          <span className="text-slate-400 text-[10px] font-bold tracking-[0.3em] uppercase mb-1" style={{ fontFamily: "Funnel Display" }}>
            Workspace Setup
          </span>
          <div className="h-1 w-12 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Dynamic Status Message */}
        <div className="min-h-[60px] flex flex-col items-center justify-center px-6">
          <p className="text-center text-sm font-medium text-slate-700 max-w-[320px] leading-relaxed animate-in fade-in slide-in-from-bottom-2 duration-500 ease-out" style={{ fontFamily: "Funnel Display" }}>
            {message}
          </p>
          <div className="flex space-x-1 mt-4">
            <div className="w-1.5 h-1.5 bg-blue-400/30 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-1.5 h-1.5 bg-blue-500/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-1.5 h-1.5 bg-blue-600/70 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    </div>
  );
};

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
  const [progressMessage, setProgressMessage] = useState('Initializing workspace configuration...')

  /**
   * Update progress message based on ranges
   */
  useEffect(() => {
    if (progress <= 20) {
      setProgressMessage('Setting up your Arches CRM instance and creating your company environment.')
    } else if (progress <= 40) {
      setProgressMessage('Mapping data sources and enabling key visualization components.')
    } else if (progress <= 60) {
      setProgressMessage('Establishing secure connections for email and system communications.')
    } else if (progress <= 80) {
      setProgressMessage('Applying encryption protocols and configuring access controls to ensure data protection.')
    } else {
      setProgressMessage('Finalizing system optimization and preparing your dashboard experience.')
    }
  }, [progress])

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
      toast.success('A new activation email has been sent to your inbox.')
    } catch (error: any) {
      toast.dismiss()
      toast.error(error.response?.data?.message || 'Failed to send email.')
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
        // Small random increments for a natural progress feel (Approx 20-30 seconds to reach 95%)
        //const step = Math.random() * 0.2 + 0.1
        const step = Math.random() * 0.6 + 0.2
        return Math.min(prev + step, 95)
      })
    }, 150)

    try {
      // Trigger API call
      const response = await api.company.createWorkspace({ company_id: data.company.id })

      // API call completed successfully
      clearInterval(animationInterval)

      // Force completion to 100%
      setProgress(100)

      // Delay slightly so user sees the 100% state before redirect
      setTimeout(() => {
        if (response.data.success && response.data.data) {
          const { token, user, company } = response.data.data
          loginDirectly(token, user, company)
          setMessage('Please wait a few moments. Redirecting to your dashboard…')
          setIsCreatingWorkspace(false)
          setStatus('fully_activated')

          setTimeout(() => {
            navigate({ to: `/${company.identifier}` })
          }, 1500)
        } else {
          toast.success('Account setup complete! Please log in.')
          setTimeout(() => {
            navigate({ to: '/sign-in' })
          }, 800)
        }
      }, 500)

    } catch (error) {
      clearInterval(animationInterval)
      console.error("Workspace creation failed", error)
      setIsCreatingWorkspace(false)
      toast.error('Encountered an error during setup. Please try refreshing or contact support.')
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
        style={{ backgroundImage: "url('../../public/images/loading.png')" }}
      />

      {/* Dark Overlay for depth and text readability */}
      <div className="absolute inset-0 z-[1] bg-slate-900/40 backdrop-blur-[1px]" />

      {/* Main Container Card */}
      <Card className="relative z-10 w-full max-w-md bg-white rounded-xl shadow-[0_32px_64px_-12px_rgba(0,0,0,0.25)] border-none overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-700 ease-out">
        <CardContent className="p-2">
          {!isCreatingWorkspace ? (
            /* Initial Status UI */
            <div className="flex flex-col items-center text-center space-y-5 py-4">
              <div className="relative">
                <div className={cn(
                  "h-24 w-24 flex items-center justify-center rounded-3xl transition-all duration-500",
                  status === 'loading' && "bg-blue-50 text-blue-600",
                  (status === 'success' || status === 'fully_activated') && "bg-green-50 text-green-500",
                  status === 'error' && "bg-red-50 text-red-500",
                  status === 'expired' && "bg-orange-50 text-orange-500"
                )}>
                  {status === 'loading' && <Loader2 className="h-12 w-12 animate-spin" />}
                  {(status === 'success' || status === 'fully_activated') && <CheckCircle className="h-12 w-12" />}
                  {status === 'error' && <XCircle className="h-12 w-12" />}
                  {status === 'expired' && <AlertCircle className="h-12 w-12" />}
                </div>
                {status === 'loading' && (
                  <div className="absolute -bottom-1 -right-1 h-8 w-8 bg-blue-600 rounded-full border-4 border-white flex items-center justify-center hidden">
                    <div className="h-3 w-3 bg-white rounded-full animate-pulse" />
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight" style={{ fontFamily: "Funnel Display" }}>
                  {status === 'loading' && 'Activating...'}
                  {status === 'success' && 'Verified!'}
                  {status === 'fully_activated' && 'Account Activated'}
                  {status === 'error' && 'Failed'}
                  {status === 'expired' && 'Expired'}
                </h2>
                <p className="text-slate-500 text-base leading-relaxed font-medium" style={{ fontFamily: "Funnel Display" }}>
                  {message}
                </p>
              </div>

              <div className="w-full pt-4">
                {status === 'success' && (
                  <div className="flex flex-col items-center space-y-5 animate-in fade-in duration-500">
                    <div className="h-0.5 w-12 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 w-1/2 animate-[shimmer_2s_infinite]" />
                    </div>
                    <p className="text-xs font-bold text-slate-400 tracking-widest" style={{ fontFamily: "Funnel Display" }}>Initializing Environment</p>
                  </div>
                )}

                {status === 'expired' && (
                  <Button
                    onClick={handleResendActivation}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-2xl h-14 text-base font-bold transition-all shadow-lg shadow-blue-200 hover:shadow-xl hover:-translate-y-0.5"
                  >
                    Resend Activation Email
                  </Button>
                )}

                {(status === 'error' || status === 'expired') && (
                  <Button
                    variant="outline"
                    onClick={() => navigate({ to: '/sign-in' })}
                    className="w-auto h-12 text-gray-800 font-bold hover:bg-slate-50 rounded-xl"
                    style={{ fontFamily: "Funnel Display" }}
                  >
                    Back to Login
                  </Button>
                )}
              </div>
            </div>
          ) : (
            /* Workspace Creation UI with Circular Progress */
            <CircularProgress progress={progress} message={progressMessage} />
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
