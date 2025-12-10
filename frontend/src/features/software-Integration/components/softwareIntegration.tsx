import { FaWhatsapp } from "react-icons/fa"
import TwilioIcon from '@/assets/softwareIntegration/TwilioIcon.svg'
import OpenAIIcon from '@/assets/softwareIntegration/OpenAIIcon.svg'
import GeminiIcon from '@/assets/softwareIntegration/GeminiIcon.svg'
import SendGridIcon from '@/assets/softwareIntegration/SendGridIcon.svg'
import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
    getWhatsAppStatus,
    disconnectWhatsApp,
    getAvailableWabaAccounts,
    selectWabaAccount,
    getStoredWabaAccounts,
    type WhatsAppCredentials,
    type WhatsAppWabaAccount
} from "@/api/whatsapp"
import IntegrationCard from "./IntegrationCard"
import { ConnectTwilio } from "../dialogs/ConnectTwilio"
import { getTwilioDetails } from "@/api/twilio"
import { ConnectOpenAI } from "../dialogs/ConnectOpenAI"
import { getGrammarProvider } from "@/api/openai"
import { ConnectGemini } from "../dialogs/ConnectGemini"
import { getGeminiProvider } from "@/api/gemini"
import { useConnectionStatusStore } from "@/stores/connectionStatus"
import { WabaSelectionModal } from "../components/WabaSelectionModal"
import { ConnectSendGrid } from "../dialogs/ConnectSendGrid"
import { getSendGridDetails } from "@/api/sendgrid";
import { useTranslation } from "react-i18next";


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
const formatExpiryDate = (dateString: string, t: any) => {
    try {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        })
    } catch {
        return t('common.invalid_date')
    }
}

export default function WhatsAppConnect() {
    const { t } = useTranslation();
    const [isConnected, setIsConnected] = useState(false)
    const [loading, setLoading] = useState(true)
    const [connecting, setConnecting] = useState(false)
    const [disconnecting, setDisconnecting] = useState(false)
    const [credentials, setCredentials] = useState<WhatsAppCredentials | null>(null)

    //  Add WABA selection state
    const [availableWabaAccounts, setAvailableWabaAccounts] = useState<WhatsAppWabaAccount[]>([])
    const [showWabaSelection, setShowWabaSelection] = useState(false)
    const [facebookResponse, setFacebookResponse] = useState<any>(null)
    const [selectedWaba, setSelectedWaba] = useState<WhatsAppWabaAccount | null>(null)

    const FACEBOOK_APP_ID = import.meta.env.VITE_PUBLIC_FACEBOOK_APP_ID;

    // Initialize Facebook SDK and check status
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

    // Check WhatsApp connection status and stored WABA accounts
    const checkConnectionStatus = async () => {
        try {
            setLoading(true)

            // Check WhatsApp connection status
            const statusData = await getWhatsAppStatus()
            setIsConnected(statusData.connected)
            if (statusData.credentials) {
                setCredentials(statusData.credentials)
            }

            // Get stored WABA accounts if connected
            if (statusData.connected) {
                try {
                    const wabaData = await getStoredWabaAccounts()
                    console.log('WABA Data:', wabaData) // Debug log

                    // Fix: Check for code 200 instead of success property
                    if (wabaData.data?.selected_waba) {
                        setSelectedWaba(wabaData.data.selected_waba)
                    }
                } catch (error) {
                    console.warn('Could not fetch stored WABA accounts:', error)
                }
            }
        } catch (error: any) {
            console.error('Error checking WhatsApp status:', error)
            setIsConnected(false)
            setSelectedWaba(null)
        } finally {
            setLoading(false)
        }
    }

    //  Handle async operations inside the callback
    const handleWabaAccountsFlow = async (response: any) => {
        const accessToken = response.authResponse.accessToken
        const userId = response.authResponse.userID

        try {
            //  Get available WABA accounts first
            const wabaResponse = await getAvailableWabaAccounts({
                access_token: accessToken,
                user_id: userId
            })

            //  Fixed: Check for success response properly based on your API response structure
            if (wabaResponse.code !== 200 || !wabaResponse.data) {
                throw new Error(wabaResponse.message || 'Failed to get WABA accounts')
            }

            const wabaAccounts = wabaResponse.data.waba_accounts

            if (wabaAccounts.length === 0) {
                toast.error(t('software_integration.whatsapp.no_waba_accounts_found'))
                setConnecting(false)
                return
            }

            //  Always show selection modal regardless of account count
            setAvailableWabaAccounts(wabaAccounts)
            setFacebookResponse(response)
            setShowWabaSelection(true)
            setConnecting(false) // Reset for modal

        } catch (error: any) {
            console.error('Error getting WABA accounts:', error)
            toast.error(error.message || t('software_integration.whatsapp.failed_to_get_waba_info'))
            setConnecting(false)
        }
    }

    //  Updated Facebook login handler with WABA selection
    const handleFacebookLogin = () => {
        if (!window.FB) {
            toast.error(t('software_integration.whatsapp.facebook_sdk_not_loaded'))
            return
        }

        setConnecting(true)

        //  Removed async keyword from the callback function
        window.FB.login(function (response: any) {
            console.log('Facebook Login Response:', response)

            if (response.status === 'connected') {
                //  Call the async function separately
                handleWabaAccountsFlow(response)
            } else {
                console.error('Facebook login failed:', response)
                toast.error(t('software_integration.whatsapp.facebook_login_failed'))
                setConnecting(false)
            }
        }, {
            scope: 'whatsapp_business_management,business_management,whatsapp_business_messaging'
        })
    }

    //  Handle WABA selection
    const handleWabaSelection = async (selectedWaba: WhatsAppWabaAccount) => {
        try {
            setConnecting(true)
            setShowWabaSelection(false)

            await selectWabaWithCredentials(facebookResponse, selectedWaba)
        } catch (error: any) {
            console.error('Error selecting WABA:', error)
            toast.error(error.message || t('software_integration.whatsapp.failed_to_select_waba'))
        } finally {
            setConnecting(false)
        }
    }

    //  Handle WABA selection cancel
    const handleWabaSelectionCancel = () => {
        setShowWabaSelection(false)
        setFacebookResponse(null)
        setAvailableWabaAccounts([])
        setConnecting(false)
    }

    //  Switch WABA Account for connected users
    const handleSwitchWaba = async () => {
        try {
            setConnecting(true)

            // Get available WABA accounts using stored credentials
            const wabaResponse = await getAvailableWabaAccounts({
                access_token: credentials?.access_token || '',
                user_id: credentials?.facebook_user_id || ''
            })

            if (wabaResponse.code !== 200 || !wabaResponse.data) {
                throw new Error(wabaResponse.message || t('software_integration.whatsapp.failed_to_get_waba_info'))
            }

            const wabaAccounts = wabaResponse.data.waba_accounts

            if (wabaAccounts.length === 0) {
                toast.error(t('software_integration.whatsapp.no_waba_accounts'))
                return
            }

            // Show selection modal with current credentials
            setAvailableWabaAccounts(wabaAccounts)
            setFacebookResponse({
                authResponse: {
                    accessToken: credentials?.access_token,
                    userID: credentials?.facebook_user_id
                }
            })
            setShowWabaSelection(true)

        } catch (error: any) {
            console.error('Error switching WABA:', error)
            toast.error(error.message || t('software_integration.whatsapp.failed_to_load_waba_accounts'))
        } finally {
            setConnecting(false)
        }
    }

    //  Select WABA and save credentials
    const selectWabaWithCredentials = async (fbResponse: any, wabaAccount: WhatsAppWabaAccount) => {
        try {
            const payload = {
                waba_id: wabaAccount.waba_id,
                waba_name: wabaAccount.waba_name,
                access_token: fbResponse.authResponse.accessToken,
                user_id: fbResponse.authResponse.userID
            }

            const result = await selectWabaAccount(payload)

            if (result.code === 200) {
                toast.success(t('software_integration.whatsapp.connect_success'), {
                    description: `Connected to ${wabaAccount.business_name}`,
                    duration: 3000
                })

                useConnectionStatusStore.getState().setWhatsAppConnectionStatus(true)
                setIsConnected(true)
                setSelectedWaba(wabaAccount) // Set immediately
                setConnecting(false)

                // Refresh status to get updated credentials and confirm selectedWaba
                setTimeout(() => {
                    checkConnectionStatus()
                }, 1000)

            } else {
                throw new Error(result.message || t('software_integration.whatsapp.connection_failed'))
            }
        } catch (error: any) {
            console.error('Failed to select WABA and save credentials:', error)
            const errorMessage = error.response?.data?.message || error.message || t('software_integration.whatsapp.connection_failed')
            toast.error(errorMessage, { duration: 3000 })
            throw error
        }
    }

    // Disconnect WhatsApp using API
    const handleDisconnect = async () => {
        try {
            setDisconnecting(true)

            await disconnectWhatsApp()

            toast.success(t('software_integration.whatsapp.disconnect_success'), { duration: 3000 })
            setIsConnected(false)
            setCredentials(null)
            setSelectedWaba(null)
            useConnectionStatusStore.getState().setWhatsAppConnectionStatus(false)
        } catch (error: any) {
            console.error('Failed to disconnect:', error)
            const errorMessage = error.response?.data?.message || t('software_integration.whatsapp.disconnect_failed')
            toast.error(errorMessage, { duration: 3000 })
        } finally {
            setDisconnecting(false)
        }
    }

    return (
        <>
            <IntegrationCard
                name={t('software_integration.whatsapp.name')}
                icon={<FaWhatsapp size={40} />}
                description={
                    <>
                        {t('software_integration.whatsapp.description')}
                        <a
                            href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started"
                            target="_blank"
                            className="text-blue-600 hover:underline"
                        >
                            {t('software_integration.common.learn_more')}
                        </a>
                        {selectedWaba && (
                            <div className="mt-2 text-sm text-muted-foreground">
                                {t('software_integration.whatsapp.connected_to')}: <span className="font-medium">{selectedWaba.business_name}</span>
                                {/*  Add switch button for connected users */}
                                <button
                                    onClick={handleSwitchWaba}
                                    className="ml-2 text-blue-600 hover:underline text-xs"
                                    disabled={connecting}
                                >
                                    {t('software_integration.whatsapp.switch_account')}
                                </button>
                            </div>
                        )}
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: credentials?.verified_name,
                    //  Removed quality and status fields
                }}
                onConnect={() => handleFacebookLogin()}
                onDisconnect={() => handleDisconnect()}
                isConnecting={connecting}
                isDisconnecting={disconnecting}
                expiryDate={formatExpiryDate(credentials?.token_expires_at || '', t)}
                integrationId="whatsapp"
            />

            {/*  WABA Selection Modal */}
            <WabaSelectionModal
                wabaAccounts={availableWabaAccounts}
                isOpen={showWabaSelection}
                onSelect={handleWabaSelection}
                onCancel={handleWabaSelectionCancel}
                isLoading={connecting}
            />
        </>
    )
}

export function TwilioConnect() {
    const { t } = useTranslation();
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
                name={t('software_integration.twilio.name')}
                icon={<img src={TwilioIcon} alt="Twilio" className="w-10 h-10" />}
                description={
                    <>
                        {t('software_integration.twilio.description')}

                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: t('software_integration.twilio.name'),
                    quality: (
                        <span className={`text-xs px-2 py-1 rounded-full  ${getQualityRatingColor("GREEN")}`}>
                            {t('software_integration.whatsapp.quality_rating_green')}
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
    const { t } = useTranslation();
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
                name={t('software_integration.openai.name')}
                icon={<img src={OpenAIIcon} alt="OpenAI" className="w-16 h-16" />}
                description={
                    <>
                        {t('software_integration.openai.description')}
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: t('software_integration.openai.name'),
                    quality: (
                        <span className="text-xs px-2 py-1 rounded-full  text-green-600 bg-green-100">
                            {t('software_integration.whatsapp.active')}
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
    const { t } = useTranslation();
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
                name={t('software_integration.gemini.name')}
                icon={<img src={GeminiIcon} alt="Gemini" className="w-16 h-16" />}
                description={
                    <>
                        {t('software_integration.gemini.description')}
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: t('software_integration.gemini.name'),
                    quality: (
                        <span className="text-xs px-2 py-1 rounded-full  text-green-600 bg-green-100">
                            {t('software_integration.whatsapp.active')}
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

export function SendGridConnect() {
    const { t } = useTranslation();
    const [isConnected, setIsConnected] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isConnecting, setConnecting] = useState(false);
    const [isDisconnecting, setDisconnecting] = useState(false);
    const [config, setConfig] = useState(null);
    const [open, setOpen] = useState(false);
    const [viewOpen, setViewOpen] = useState(false);

    const fetchSendGridDetails = async () => {
        try {
            const sendgridDetails = await getSendGridDetails();
            if (sendgridDetails) {
                setIsConnected(true);
                setConfig(sendgridDetails);
                useConnectionStatusStore.getState().setSendGridConnectionStatus(true);
            } else {
                useConnectionStatusStore.getState().setSendGridConnectionStatus(false);
                setIsConnected(false);
            }
        } catch (error) {
            console.error("Error fetching SendGrid details:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSendGridDetails();
    }, [isConnecting, isDisconnecting]);

    return (
        <>
            <IntegrationCard
                name={t('software_integration.sendgrid.name')}
                icon={<img src={SendGridIcon} alt="SendGrid" className="w-10 h-10" />}
                description={
                    <>
                        {t('software_integration.sendgrid.description')}
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: t('software_integration.sendgrid.name'),
                    quality: (
                        <span className="text-xs px-2 py-1 rounded-full  bg-green-100 text-green-700">
                            {t('software_integration.whatsapp.active')}
                        </span>
                    ),
                    status: "active",
                }}
                onConnect={() => setOpen(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                expiryDate=""
            />

            <ConnectSendGrid
                configData={config || {}}
                open={open}
                setOpen={setOpen}
                setViewOpen={setViewOpen}
                openView={viewOpen}
                setConnecting={setConnecting}
                setDisconnecting={setDisconnecting}
            />
        </>
    );
}