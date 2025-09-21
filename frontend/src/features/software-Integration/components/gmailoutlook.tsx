import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SiGmail} from "react-icons/si"
import { useEffect, useState, useRef } from "react"
import { toast } from "sonner"
import {
    getEmailIntegrationStatus,
    saveGmailCredentials,
    disconnectGmail,
    saveOutlookCredentials,
    disconnectOutlook,
    type EmailStatus
} from "@/api/gmailoutlook"

declare global {
    interface Window {
        google: {
            accounts: {
                oauth2: {
                    initTokenClient: (config: any) => any;
                };
                id: {
                    initialize: (config: any) => void;
                    prompt: () => void;
                };
            };
        };
        Msal: any;
    }
}

export default function EmailIntegration() {
    const [emailStatus, setEmailStatus] = useState<EmailStatus | null>(null)
    const [loading, setLoading] = useState(true)
    const [gmailConnecting, setGmailConnecting] = useState(false)
    const [outlookConnecting, setOutlookConnecting] = useState(false)
    const [gmailDisconnecting, setGmailDisconnecting] = useState(false)
    const [outlookDisconnecting, setOutlookDisconnecting] = useState(false)
    const [scriptsLoaded, setScriptsLoaded] = useState({ google: false, microsoft: false })
    
    const googleTokenClientRef = useRef<any>(null)

    const GOOGLE_CLIENT_ID = import.meta.env.VITE_PUBLIC_GOOGLE_CLIENT_ID;
    const MICROSOFT_CLIENT_ID = import.meta.env.VITE_PUBLIC_MICROSOFT_CLIENT_ID;

    // Initialize APIs
    useEffect(() => {
        const loadGoogleIdentityServices = () => {
            if (window.google || scriptsLoaded.google) return Promise.resolve()

            return new Promise<void>((resolve, reject) => {
                const script = document.createElement('script')
                script.src = 'https://accounts.google.com/gsi/client'
                script.async = true
                script.defer = true
                script.onload = () => {
                    // Initialize Google Identity Services
                    if (window.google) {
                        // Create OAuth2 token client
                        googleTokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
                            client_id: GOOGLE_CLIENT_ID,
                            scope: 'https://www.googleapis.com/auth/gmail.readonly profile email',
                            callback: handleGoogleTokenResponse,
                        });

                        setScriptsLoaded(prev => ({ ...prev, google: true }))
                        resolve()
                    } else {
                        reject(new Error('Google Identity Services not loaded'))
                    }
                }
                script.onerror = reject
                document.head.appendChild(script)
            })
        }

        const loadMicrosoftSDK = () => {
            if (window.Msal || scriptsLoaded.microsoft) return Promise.resolve()

            return new Promise<void>((resolve, reject) => {
                const script = document.createElement('script')
                script.src = 'https://alcdn.msauth.net/lib/1.4.18/js/msal.min.js'
                script.async = true
                script.onload = () => {
                    setScriptsLoaded(prev => ({ ...prev, microsoft: true }))
                    resolve()
                }
                script.onerror = reject
                document.head.appendChild(script)
            })
        }

        const initializeAPIs = async () => {
            try {
                await Promise.all([
                    loadGoogleIdentityServices(),
                    loadMicrosoftSDK()
                ])
                await checkIntegrationStatus()
            } catch (error) {
                console.error('Failed to load external APIs:', error)
                toast.error('Failed to load authentication libraries. Please refresh the page.')
            }
        }

        initializeAPIs()
    }, [GOOGLE_CLIENT_ID, MICROSOFT_CLIENT_ID])

    // Handle Google token response
    const handleGoogleTokenResponse = async (response: any) => {
        if (response.error) {
            console.error('Google token error:', response.error)
            toast.error('Gmail login failed. Please try again.')
            setGmailConnecting(false)
            return
        }

        try {
            // Get user profile information
            const profileResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
                headers: {
                    'Authorization': `Bearer ${response.access_token}`
                }
            })
            
            const profile = await profileResponse.json()

            const credentials = {
                access_token: response.access_token,
                refresh_token: '', // Google Identity Services handles refresh tokens differently
                expires_in: 3600 // Default 1 hour, adjust as needed
            }

            await saveGmailCredentials(credentials)
            toast.success('Gmail connected successfully!')
            await checkIntegrationStatus()
            
        } catch (error: any) {
            console.error('Failed to save Gmail credentials:', error)
            toast.error('Failed to connect Gmail. Please try again.')
        } finally {
            setGmailConnecting(false)
        }
    }

    // Check email integration status
    const checkIntegrationStatus = async () => {
        try {
            setLoading(true)
            const statusData = await getEmailIntegrationStatus()
            setEmailStatus(statusData)
        } catch (error: any) {
            console.error('Error checking email integration status:', error)
        } finally {
            setLoading(false)
        }
    }

    // Gmail login handler using new Google Identity Services
    const handleGmailLogin = async () => {
        if (!googleTokenClientRef.current || !scriptsLoaded.google) {
            toast.error('Google API not ready. Please wait and try again.')
            return
        }

        try {
            setGmailConnecting(true)
            
            // Request access token using the new OAuth2 token client
            googleTokenClientRef.current.requestAccessToken({
                prompt: 'consent'
            });
            
        } catch (error: any) {
            console.error('Gmail login failed:', error)
            toast.error('Gmail login failed. Please try again.')
            setGmailConnecting(false)
        }
    }

    // Outlook login handler
    const handleOutlookLogin = async () => {
        if (!window.Msal || !scriptsLoaded.microsoft) {
            toast.error('Microsoft API not ready. Please wait and try again.')
            return
        }

        try {
            setOutlookConnecting(true)

            const msalConfig = {
                auth: {
                    clientId: MICROSOFT_CLIENT_ID,
                    authority: 'https://login.microsoftonline.com/common',
                    redirectUri: window.location.origin
                },
                cache: {
                    cacheLocation: 'sessionStorage',
                    storeAuthStateInCookie: true
                }
            }

            const msalInstance = new window.Msal.UserAgentApplication(msalConfig)

            const loginResponse = await msalInstance.loginPopup({
                scopes: ['https://graph.microsoft.com/mail.read', 'profile', 'openid', 'email'],
                prompt: 'select_account'
            })

            const tokenResponse = await msalInstance.acquireTokenSilent({
                scopes: ['https://graph.microsoft.com/mail.read'],
                account: loginResponse.account
            })

            const credentials = {
                access_token: tokenResponse.accessToken,
                refresh_token: 'MSAL_MANAGED',
                expires_in: Math.floor((tokenResponse.expiresOn.getTime() - Date.now()) / 1000)
            }

            await saveOutlookCredentials(credentials)
            toast.success('Outlook connected successfully!')
            await checkIntegrationStatus()
            
        } catch (error: any) {
            console.error('Outlook login failed:', error)
            if (error.errorCode === 'user_cancelled') {
                toast.error('Login cancelled by user')
            } else {
                toast.error('Outlook login failed. Please try again.')
            }
        } finally {
            setOutlookConnecting(false)
        }
    }

    // Disconnect Gmail
    const handleGmailDisconnect = async () => {
        try {
            setGmailDisconnecting(true)
            await disconnectGmail()
            toast.success('Gmail disconnected successfully!')
            await checkIntegrationStatus()
            
            // Note: Google Identity Services doesn't have a direct sign-out method
            // The token will expire naturally or you can revoke it server-side
            
        } catch (error: any) {
            console.error('Failed to disconnect Gmail:', error)
            const errorMessage = error.response?.data?.message || 'Failed to disconnect Gmail. Please try again.'
            toast.error(errorMessage)
        } finally {
            setGmailDisconnecting(false)
        }
    }

    // Disconnect Outlook
    const handleOutlookDisconnect = async () => {
        try {
            setOutlookDisconnecting(true)
            await disconnectOutlook()
            toast.success('Outlook disconnected successfully!')
            await checkIntegrationStatus()
        } catch (error: any) {
            console.error('Failed to disconnect Outlook:', error)
            const errorMessage = error.response?.data?.message || 'Failed to disconnect Outlook. Please try again.'
            toast.error(errorMessage)
        } finally {
            setOutlookDisconnecting(false)
        }
    }

    const formatConnectedDate = (dateString: string) => {
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            })
        } catch {
            return 'Invalid date'
        }
    }

    const formatExpiryDate = (dateString: string) => {
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            })
        } catch {
            return 'Invalid date'
        }
    }

    const getStatusColor = (connected: boolean) => {
        return connected ? 'text-green-600' : 'text-gray-600'
    }

    const EmailCard = ({ 
        title, 
        icon, 
        connected, 
        email, 
        connectedAt, 
        expiresAt,
        onConnect, 
        onDisconnect, 
        connecting, 
        disconnecting, 
        description,
        apiReady
    }: {
        title: string
        icon: React.ReactNode
        connected: boolean
        email: string | null
        connectedAt: string | null
        expiresAt?: string | null
        onConnect: () => void
        onDisconnect: () => void
        connecting: boolean
        disconnecting: boolean
        description: string
        apiReady: boolean
    }) => (
        <Card className="w-full max-w-sm text-center shadow-lg rounded-2xl">
            <CardContent className="flex flex-col items-center p-6 space-y-6">
                {/* Icon with status indicator */}
                <div className="relative">
                    <div className="bg-blue-500 text-white p-4 rounded-full shadow-md">
                        {icon}
                    </div>
                    {!loading && (
                        <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${connected ? 'bg-green-500' : 'bg-gray-400'}`}>
                        </div>
                    )}
                </div>

                {/* Title and Status */}
                <div>
                    <h2 className="text-xl font-semibold font-funnel">{title}</h2>
                    <p className={`text-sm mt-1 font-funnel ${getStatusColor(connected)}`}>
                        {loading ? 'Checking status...' : 
                         !apiReady ? 'Loading API...' :
                         connected ? 'Connected' : 'Not Connected'}
                    </p>
                </div>

                {/* Connection Details */}
                {connected && email && (
                    <div className="w-full space-y-2 text-left bg-gray-50 p-3 rounded-lg">
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-600 font-funnel">Email:</span>
                            <span className="text-sm font-medium font-funnel truncate ml-2">{email}</span>
                        </div>
                        {connectedAt && (
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600 font-funnel">Connected:</span>
                                <span className="text-sm font-medium font-funnel">{formatConnectedDate(connectedAt)}</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Description */}
                <p className="text-gray-600 text-sm leading-relaxed font-funnel text-center">
                    {connected 
                        ? `Your ${title} account is connected and ready to sync emails.`
                        : description
                    }
                </p>

                {/* Action Button */}
                <Button
                    className={`w-full font-medium font-funnel py-2 rounded-xl ${connected
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                    onClick={connected ? onDisconnect : onConnect}
                    disabled={loading || connecting || disconnecting || !apiReady}
                >
                    {loading ? 'Checking...' : 
                     !apiReady ? 'Loading API...' :
                     connecting ? 'Connecting...' : 
                     disconnecting ? 'Disconnecting...' : 
                     connected ? 'Disconnect' : 'Connect'}
                </Button>

                {/* Token Expiry Warning - Same as WhatsApp */}
                {connected && expiresAt && (
                    <div className="w-full text-center">
                        <p className="text-xs text-gray-500 font-funnel">
                            Token expires: {formatExpiryDate(expiresAt)}
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    )

    return (
        <div className="flex flex-wrap gap-6 items-start justify-start bg-gray-50 p-4">
            <EmailCard
                title="Gmail"
                icon={<SiGmail size={50} />}
                connected={emailStatus?.gmail?.connected || false}
                email={emailStatus?.gmail?.email}
                connectedAt={emailStatus?.gmail?.connected_at}
                expiresAt={emailStatus?.gmail?.expires_at}
                onConnect={handleGmailLogin}
                onDisconnect={handleGmailDisconnect}
                connecting={gmailConnecting}
                disconnecting={gmailDisconnecting}
                description="Connect your Gmail with Arches CRM to bring all conversations in one place. Stay on top of client communication without switching tabs. Work smarter with a unified, streamlined workflow."
                apiReady={scriptsLoaded.google}
            />

            {/* <EmailCard
                title="Outlook"
                icon={<SiMicrosoftoutlook size={50} />}
                connected={emailStatus?.outlook?.connected || false}
                email={emailStatus?.outlook?.email}
                connectedAt={emailStatus?.outlook?.connected_at}
                expiresAt={emailStatus?.outlook?.expires_at}
                onConnect={handleOutlookLogin}
                onDisconnect={handleOutlookDisconnect}
                connecting={outlookConnecting}
                disconnecting={outlookDisconnecting}
                description="Connect your Outlook with Arches CRM to centralize all your email communications. Enhance productivity with seamless email integration and unified client management."
                apiReady={scriptsLoaded.microsoft}
            /> */}
        </div>
    )
}