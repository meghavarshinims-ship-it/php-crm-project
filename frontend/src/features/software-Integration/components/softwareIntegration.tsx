import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FaWhatsapp } from "react-icons/fa"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { 
    getWhatsAppStatus, 
    saveWhatsAppCredentials, 
    disconnectWhatsApp,
    type WhatsAppCredentials
} from "@/api/whatsapp"

export default function WhatsAppConnect() {
    const [isConnected, setIsConnected] = useState(false)
    const [loading, setLoading] = useState(true)
    const [connecting, setConnecting] = useState(false)
    const [disconnecting, setDisconnecting] = useState(false)
    const [credentials, setCredentials] = useState<WhatsAppCredentials | null>(null)
    
    const FACEBOOK_APP_ID = import.meta.env.VITE_PUBLIC_FACEBOOK_APP_ID;
    

    // Initialize Facebook SDK
    useEffect(() => {
        const initFacebookSDK = () => {
            // Check if Facebook SDK is already loaded
            if (window.FB) {
                return
            }

            window.fbAsyncInit = function() {
                window.FB.init({
                    appId: FACEBOOK_APP_ID,
                    cookie: true,
                    xfbml: true,
                    version: 'v23.0'
                })
            }

            // Load Facebook SDK
            const script = document.createElement('script')
            script.src = "https://connect.facebook.net/en_US/sdk.js"
            script.async = true
            script.defer = true
            document.body.appendChild(script)
        }

        initFacebookSDK()
        checkConnectionStatus()
    }, [])

    // Check WhatsApp connection status
    const checkConnectionStatus = async () => {
        try {
            setLoading(true)
            const statusData = await getWhatsAppStatus()
            setIsConnected(statusData.connected)
            if (statusData.credentials) {
                setCredentials(statusData.credentials)
            }
        } catch (error: any) {
            console.error('Error checking WhatsApp status:', error)
            setIsConnected(false)
            // Don't show error toast for initial status check
        } finally {
            setLoading(false)
        }
    }

    // Facebook login handler
    const handleFacebookLogin = () => {
        if (!window.FB) {
            toast.error('Facebook SDK not loaded. Please refresh the page and try again.')
            return
        }

        setConnecting(true)
        
        window.FB.login(function(response: any) {
            console.log('Facebook Login Response:', response)
            
            if (response.status === 'connected') {
                const accessToken = response.authResponse.accessToken
                const userId = response.authResponse.userID
                
                // Save credentials to backend
                saveCredentials(accessToken, userId)
            } else {
                console.error('Facebook login failed:', response)
                toast.error('Facebook login failed. Please try again.')
                setConnecting(false)
            }
        }, {
            scope: 'whatsapp_business_management,business_management,pages_manage_metadata'
        })
    }

    // Save credentials to backend using API
    const saveCredentials = async (accessToken: string, userId: string) => {
        try {
            const payload = {
                access_token: accessToken,
                user_id: userId
            }

            await saveWhatsAppCredentials(payload)
            
            toast.success('WhatsApp connected successfully!')
            setIsConnected(true)
            // Refresh status to get credentials
            await checkConnectionStatus()
        } catch (error: any) {
            console.error('Failed to save credentials:', error)
            const errorMessage = error.response?.data?.message || 'Failed to connect WhatsApp. Please try again.'
            toast.error(errorMessage)
        } finally {
            setConnecting(false)
        }
    }

    // Disconnect WhatsApp using API
    const handleDisconnect = async () => {
        try {
            setDisconnecting(true)
            
            await disconnectWhatsApp()
            
            toast.success('WhatsApp disconnected successfully!')
            setIsConnected(false)
            setCredentials(null)
        } catch (error: any) {
            console.error('Failed to disconnect:', error)
            const errorMessage = error.response?.data?.message || 'Failed to disconnect WhatsApp. Please try again.'
            toast.error(errorMessage)
        } finally {
            setDisconnecting(false)
        }
    }

    const getButtonText = () => {
        if (loading) return 'Checking...'
        if (connecting) return 'Connecting...'
        if (disconnecting) return 'Disconnecting...'
        return isConnected ? 'Disconnect' : 'Connect'
    }

    const getStatusColor = () => {
        if (loading) return 'text-gray-500'
        return isConnected ? 'text-green-600' : 'text-gray-600'
    }

    const getQualityRatingColor = (rating: string) => {
        switch (rating?.toUpperCase()) {
            case 'GREEN':
                return 'text-green-600 bg-green-100'
            case 'YELLOW':
                return 'text-yellow-600 bg-yellow-100'
            case 'RED':
                return 'text-red-600 bg-red-100'
            default:
                return 'text-gray-600 bg-gray-100'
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

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
            <Card className="w-full max-w-sm text-center shadow-lg rounded-2xl">
                <CardContent className="flex flex-col items-center p-6 space-y-6">
                    {/* WhatsApp Icon with status indicator */}
                    <div className="relative">
                        <div className="bg-green-500 text-white p-4 rounded-full shadow-md">
                            <FaWhatsapp size={50} />
                        </div>
                        {!loading && (
                            <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${isConnected ? 'bg-green-500' : 'bg-gray-400'}`}>
                            </div>
                        )}
                    </div>

                    {/* Title and Status */}
                    <div>
                        <h2 className="text-xl font-semibold font-funnel">WhatsApp</h2>
                        <p className={`text-sm mt-1 font-funnel ${getStatusColor()}`}>
                            {loading ? 'Checking status...' : isConnected ? 'Connected' : 'Not Connected'}
                        </p>
                    </div>

                    {/* Connection Details */}
                    {isConnected && credentials && (
                        <div className="w-full space-y-2 text-left bg-gray-50 p-3 rounded-lg">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600 font-funnel">Account:</span>
                                <span className="text-sm font-medium font-funnel">{credentials.verified_name}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600 font-funnel">Quality:</span>
                                <span className={`text-xs px-2 py-1 rounded-full font-funnel ${getQualityRatingColor(credentials.quality_rating)}`}>
                                    {credentials.quality_rating}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600 font-funnel">Status:</span>
                                <span className="text-sm font-medium font-funnel capitalize">{credentials.status}</span>
                            </div>
                        </div>
                    )}

                    {/* Description */}
                    <p className="text-gray-600 text-sm leading-relaxed font-funnel">
                        {isConnected 
                            ? "Your WhatsApp Business account is connected and ready to use."
                            : <>
                                Integrate WhatsApp to connect with over <b>2 billion customers</b>
                                {" "}on their favorite messaging app, and accelerate your business growth.{" "}
                                <a href="#" className="text-blue-600 hover:underline">
                                    Learn More
                                </a>
                              </>
                        }
                    </p>

                    {/* Action Button */}
                    <Button 
                        className={`w-full font-medium font-funnel py-2 rounded-xl ${
                            isConnected 
                                ? 'bg-red-600 hover:bg-red-700 text-white' 
                                : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                        onClick={isConnected ? handleDisconnect : handleFacebookLogin}
                        disabled={loading || connecting || disconnecting}
                    >
                        {getButtonText()}
                    </Button>

                    {/* Token Expiry Warning */}
                    {isConnected && credentials && (
                        <div className="w-full text-center">
                            <p className="text-xs text-gray-500 font-funnel">
                                Token expires: {formatExpiryDate(credentials.token_expires_at)}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}