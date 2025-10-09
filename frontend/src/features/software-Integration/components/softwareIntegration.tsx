import { FaWhatsapp } from "react-icons/fa"
import TwilioIcon from '@/assets/softwareIntegration/TwilioIcon.svg'
import OpenAIIcon from '@/assets/softwareIntegration/OpenAIIcon.svg'
import GeminiIcon from '@/assets/softwareIntegration/GeminiIcon.svg'
import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
    getWhatsAppStatus,
    saveWhatsAppCredentials,
    disconnectWhatsApp,
    type WhatsAppCredentials
} from "@/api/whatsapp"
import IntegrationCard from "./IntegrationCard"
import { ConnectTwilio } from "../dialogs/ConnectTwilio"
import { getTwilioDetails } from "@/api/twilio"

// import { getOpenAIDetails } from "@/api/openai"  
import { ConnectOpenAI } from "../dialogs/ConnectOpenAI"
import { getGrammarProvider } from "@/api/openai"

import { ConnectGemini } from "../dialogs/ConnectGemini"
import { getGeminiProvider } from "@/api/gemini"
import { useConnectionStatusStore } from "@/stores/connectionStatus"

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

            window.fbAsyncInit = function () {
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

        window.FB.login(function (response: any) {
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
            scope: 'whatsapp_business_management,business_management,whatsapp_business_messaging'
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

            toast.success('WhatsApp connected successfully!', { duration: 3000 })
            useConnectionStatusStore.getState().setWhatsAppConnectionStatus(true)
            setIsConnected(true)
            // Refresh status to get credentials
            await checkConnectionStatus()
        } catch (error: any) {
            console.error('Failed to save credentials:', error)
            const errorMessage = error.response?.data?.message || 'Failed to connect WhatsApp. Please try again.'
            toast.error(errorMessage, { duration: 3000 })
        } finally {
            setConnecting(false)
        }
    }

    // Disconnect WhatsApp using API
    const handleDisconnect = async () => {
        try {
            setDisconnecting(true)

            await disconnectWhatsApp()

            toast.success('WhatsApp disconnected successfully!', { duration: 3000 })
            setIsConnected(false)
            setCredentials(null)
            useConnectionStatusStore.getState().setWhatsAppConnectionStatus(false)
        } catch (error: any) {
            console.error('Failed to disconnect:', error)
            const errorMessage = error.response?.data?.message || 'Failed to disconnect WhatsApp. Please try again.'
            toast.error(errorMessage, { duration: 3000 })
        } finally {
            setDisconnecting(false)
        }
    }

    return (
        <IntegrationCard
            name="WhatsApp"
            icon={<FaWhatsapp size={40} />}
            description={
                <>
                    Integrate WhatsApp to connect with over <b>2 billion customers</b>{" "}
                    worldwide.{" "}
                    <a
                        href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started"
                        target="_blank"
                        className="text-blue-600 hover:underline"
                    >
                        Learn More
                    </a>
                </>
            }
            isConnected={isConnected}
            isLoading={loading}
            credentials={{
                account: credentials?.verified_name,
                quality: (
                    <span className={`text-xs px-2 py-1 rounded-full font-funnel ${getQualityRatingColor(credentials?.quality_rating || '')}`}>
                        {credentials?.quality_rating}
                    </span>
                ),
                status: credentials?.status,
            }}
            onConnect={() => handleFacebookLogin()}
            onDisconnect={() => handleDisconnect()}
            isConnecting={connecting}
            isDisconnecting={disconnecting}
            expiryDate={formatExpiryDate(credentials?.token_expires_at || '')}
        />
    )
}

export function TwilioConnect() {
    const [isConnected, setIsConnected] = useState(false)
    const [loading, setLoading] = useState(true)
    const [isConnecting, setConnecting] = useState(false)
    const [isDisconnecting, setDisconnecting] = useState(false)
    const [config, setConfig] = useState(null)
    const [open, setOpen] = useState(false)
    const [viewOpen, setViewOpen] = useState(false);

    const handleConnect = (value: boolean) => {
        setOpen(value)
    }
    
    const fetchTwilioDetails = async () => {
        try {
            const twilioDetails = await getTwilioDetails()
            if (twilioDetails !== null) {
                setIsConnected(true)
                const data = JSON.parse(twilioDetails.value)
                setConfig(data)
                useConnectionStatusStore.getState().setTwilioConfig(data)
                useConnectionStatusStore.getState().setTwilioConnectionStatus(true)
            } else {
                useConnectionStatusStore.getState().setTwilioConfig({})
                useConnectionStatusStore.getState().setTwilioConnectionStatus(false)
                setIsConnected(false)
            }
        } catch (error) {
            console.error('Error fetching Twilio details:', error)
        } finally {
            setLoading(false)
        }
    }
    useEffect(() => {
        fetchTwilioDetails()
    }, [])

    useEffect(() => {
        fetchTwilioDetails()
    }, [isConnecting, isDisconnecting])

    return (
        <>
            <IntegrationCard
                name="Twilio"
                icon={<img src={TwilioIcon} alt="Twilio" className="w-10 h-10" />}
                description={
                    <>
                        Integrate Twilio to connect with over <b>2 billion customers</b>{" "}
                        worldwide.{" "}
                       
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: "Twilio",
                    quality: (
                        <span className={`text-xs px-2 py-1 rounded-full font-funnel ${getQualityRatingColor("GREEN")}`}>
                            GREEN
                        </span>
                    ),
                    status: "active",
                }}
                onConnect={() => handleConnect(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                expiryDate={''}
            />
            <ConnectTwilio configData={config} open={open} setOpen={handleConnect} setViewOpen={setViewOpen} openView={viewOpen} setConnecting={setConnecting} setDisconnecting={setDisconnecting} />
        </>
    )
}

export function OpenAIConnect() {
    const [isConnected, setIsConnected] = useState(false)
    const [loading, setLoading] = useState(true)
    const [isConnecting, setConnecting] = useState(false)
    const [isDisconnecting, setDisconnecting] = useState(false)
    const [config, setConfig] = useState<any>(null)
    const [open, setOpen] = useState(false)
    const [viewOpen, setViewOpen] = useState(false)

    const handleConnect = (value: boolean) => {
        setOpen(value)
    }

    const fetchOpenAIDetails = async () => {
        try {
            const openaiDetails = await getGrammarProvider("OpenAI")
            if (openaiDetails !== null) {
                setIsConnected(true)
                const data = JSON.parse(openaiDetails.value)
                setConfig(data)
            } else {
                setIsConnected(false)
            }
        } catch (error) {
            console.error("Error fetching OpenAI details:", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchOpenAIDetails()
    }, [])

    useEffect(() => {
        fetchOpenAIDetails()
    }, [isConnecting, isDisconnecting])

    return (
        <>
            <IntegrationCard
                name="OpenAI"
                icon={<img src={OpenAIIcon} alt="OpenAI" className="w-16 h-16" />}
                description={
                    <>
                        Integrate OpenAI to power <b>AI-driven workflows</b>, chatbots,
                        and automation with intelligent APIs.
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: "OpenAI",
                    quality: (
                        <span className="text-xs px-2 py-1 rounded-full font-funnel text-green-600 bg-green-100">
                            ACTIVE
                        </span>
                    ),
                    status: "active",
                }}
                onConnect={() => handleConnect(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                expiryDate={""}
            />
            <ConnectOpenAI
                configData={config}
                open={open}
                setOpen={handleConnect}
                setViewOpen={setViewOpen}
                openView={viewOpen}
                setConnecting={setConnecting}
                setDisconnecting={setDisconnecting}
            />
        </>
    )
}

export function GeminiConnect() {
    const [isConnected, setIsConnected] = useState(false)
    const [loading, setLoading] = useState(true)
    const [isConnecting, setConnecting] = useState(false)
    const [isDisconnecting, setDisconnecting] = useState(false)
    const [config, setConfig] = useState<any>(null)
    const [open, setOpen] = useState(false)
    const [viewOpen, setViewOpen] = useState(false)

    const handleConnect = (value: boolean) => {
        setOpen(value)
    }

    const fetchGeminiDetails = async () => {
        try {
            const geminiDetails = await getGeminiProvider("Gemini")
            if (geminiDetails !== null) {
                setIsConnected(true)
                const data = JSON.parse(geminiDetails.value)
                setConfig(data)
            } else {
                setIsConnected(false)
            }
        } catch (error) {
            console.error("Error fetching Gemini details:", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchGeminiDetails()
    }, [])

    useEffect(() => {
        fetchGeminiDetails()
    }, [isConnecting, isDisconnecting])

    return (
        <>
            <IntegrationCard
                name="Gemini"
                icon={<img src={GeminiIcon} alt="Gemini" className="w-16 h-16" />}
                description={
                    <>
                        Integrate Gemini to power <b>AI-driven workflows</b>, chatbots,
                        and automation with intelligent APIs.
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: "Gemini",
                    quality: (
                        <span className="text-xs px-2 py-1 rounded-full font-funnel text-green-600 bg-green-100">
                            ACTIVE
                        </span>
                    ),
                    status: "active",
                }}
                onConnect={() => handleConnect(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                expiryDate={""}
            />
            <ConnectGemini
                configData={config}
                open={open}
                setOpen={handleConnect}
                setViewOpen={setViewOpen}
                openView={viewOpen}
                setConnecting={setConnecting}
                setDisconnecting={setDisconnecting}
            />
        </>
    )
}