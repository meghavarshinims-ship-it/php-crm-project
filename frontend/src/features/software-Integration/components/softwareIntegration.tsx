import TwilioIcon from '@/assets/softwareIntegration/TwilioIcon.svg'
import OpenAIIcon from '@/assets/softwareIntegration/OpenAIIcon.svg'
import GeminiIcon from '@/assets/softwareIntegration/GeminiIcon.svg'
import SendGridIcon from '@/assets/softwareIntegration/SendGridIcon.svg'
import { useEffect, useState, useRef } from "react"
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
import { getSendGridDetails } from "@/api/sendgrid"
import { useTranslation } from "react-i18next"
import { createGoogleCalendarIntegration, getGoogleCalendarAccounts, disconnectGoogleCalendarAccount, disconnectAllGoogleCalendarAccounts, GoogleCalendarAccount, setDefaultGoogleCalendarAccount } from "@/api/googleCalendar"
// Removed unused Card, CardContent imports
import { Button } from "@/components/ui/button"
import { Settings } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { AccountListSkeleton } from "@/features/email/AccountListSkeleton"
import AccountList, { Account } from "@/features/email/AccountList"
import DisconnectConfirmDialog from "@/features/email/DisconnectConfirmDialog"
import SignOutAllConfirmDialog from "@/features/email/SignOutAllConfirmDialog"
import WhatsAppIcon from '@/assets/whatsapp.svg'
import GmeetIcon from '@/assets/GMeet.svg'
import TeamsIcon from '@/assets/teams.svg'
import { GoogleMapsConnect } from "./GoogleMapsConnect"
import { createOutlookCalendarIntegration, getOutlookCalendarAccounts, disconnectOutlookCalendarAccount, disconnectAllOutlookCalendarAccounts, OutlookCalendarAccount, setDefaultOutlookCalendarAccount } from "@/api/outlookCalendar"
import SlackIcon from '@/assets/slack.svg'
import ZoomIcon from '@/assets/zoomIcon.svg'
import { createSlackIntegration, getSlackAccounts, disconnectSlackAccount, disconnectAllSlackAccounts, SlackAccount, setDefaultSlackAccount } from "@/api/slack"
import { createZoomIntegration, getZoomAccounts, disconnectZoomAccount, disconnectAllZoomAccounts, ZoomAccount, setDefaultZoomAccount } from "@/api/zoom"
import DriveIcon from '@/assets/google-drive.svg'
import { getGoogleDriveStatus, disconnectGoogleDrive } from "@/api/googleDrive"
import { getDropboxStatus, disconnectDropbox } from "@/api/dropbox"
import DropboxIcon from '@/assets/dropbox.svg'

const openPopup = (url: string, title: string) => {
    const width = 600
    const height = 700
    const left = window.screenX + (window.outerWidth - width) / 2
    const top = window.screenY + (window.outerHeight - height) / 2
    return window.open(
        url,
        title,
        `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,scrollbars=yes,status=yes`
    )
}

// Removed unused utility functions

export default function WhatsAppConnect() {
    const { t } = useTranslation()
    const [isConnected, setIsConnected] = useState(false)
    const [loading, setLoading] = useState(true)
    const [connecting, setConnecting] = useState(false)
    const [disconnecting, setDisconnecting] = useState(false)
    const [credentials, setCredentials] = useState<WhatsAppCredentials | null>(null)

    const [availableWabaAccounts, setAvailableWabaAccounts] = useState<WhatsAppWabaAccount[]>([])
    const [showWabaSelection, setShowWabaSelection] = useState(false)
    const [facebookResponse, setFacebookResponse] = useState<any>(null)
    const [selectedWaba, setSelectedWaba] = useState<WhatsAppWabaAccount | null>(null)

    const FACEBOOK_APP_ID = import.meta.env.VITE_PUBLIC_FACEBOOK_APP_ID;

    useEffect(() => {
        const initFacebookSDK = () => {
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

            const script = document.createElement('script')
            script.src = "https://connect.facebook.net/en_US/sdk.js"
            script.async = true
            script.defer = true
            document.body.appendChild(script)
        }

        initFacebookSDK()
        checkConnectionStatus()
    }, [])

    const checkConnectionStatus = async () => {
        try {
            setLoading(true)

            const statusData = await getWhatsAppStatus()
            setIsConnected(statusData.connected)
            if (statusData.credentials) {
                setCredentials(statusData.credentials)
            }

            if (statusData.connected) {
                try {
                    const wabaData = await getStoredWabaAccounts()
                    console.log('WABA Data:', wabaData)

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

    const handleWabaAccountsFlow = async (response: any) => {
        const accessToken = response.authResponse.accessToken
        const userId = response.authResponse.userID

        try {
            const wabaResponse = await getAvailableWabaAccounts({
                access_token: accessToken,
                user_id: userId
            })

            if (wabaResponse.code !== 200 || !wabaResponse.data) {
                throw new Error(wabaResponse.message || t('integrations.whatsapp.errors.failed_to_get_waba'))
            }

            const wabaAccounts = wabaResponse.data.waba_accounts

            if (wabaAccounts.length === 0) {
                toast.error(t('integrations.whatsapp.errors.no_waba_found'), { duration: 3000 })
                setConnecting(false)
                return
            }

            setAvailableWabaAccounts(wabaAccounts)
            setFacebookResponse(response)
            setShowWabaSelection(true)
            setConnecting(false)

        } catch (error: any) {
            console.error('Error getting WABA accounts:', error)
            toast.error(error.message || t('integrations.whatsapp.errors.failed_to_get_waba_info'), { duration: 3000 })
            setConnecting(false)
        }
    }

    const handleFacebookLogin = () => {
        if (!window.FB) {
            toast.error(t('integrations.whatsapp.errors.facebook_sdk_not_loaded'), { duration: 3000 })
            return
        }

        setConnecting(true)

        window.FB.login(function (response: any) {
            console.log('Facebook Login Response:', response)

            if (response.status === 'connected') {
                handleWabaAccountsFlow(response)
            } else {
                console.error('Facebook login failed:', response)
                toast.error(t('integrations.whatsapp.errors.facebook_login_failed'), { duration: 3000 })
                setConnecting(false)
            }
        }, {
            scope: 'whatsapp_business_management,business_management,whatsapp_business_messaging'
        })
    }

    const handleWabaSelection = async (selectedWaba: WhatsAppWabaAccount) => {
        try {
            setConnecting(true)
            setShowWabaSelection(false)

            await selectWabaWithCredentials(facebookResponse, selectedWaba)
        } catch (error: any) {
            console.error('Error selecting WABA:', error)
            toast.error(error.message || t('integrations.whatsapp.errors.failed_to_select_waba'), { duration: 3000 })
        } finally {
            setConnecting(false)
        }
    }

    const handleWabaSelectionCancel = () => {
        setShowWabaSelection(false)
        setFacebookResponse(null)
        setAvailableWabaAccounts([])
        setConnecting(false)
    }

    const handleSwitchWaba = async () => {
        try {
            setConnecting(true)

            const wabaResponse = await getAvailableWabaAccounts({
                access_token: credentials?.access_token || '',
                user_id: credentials?.facebook_user_id || ''
            })

            if (wabaResponse.code !== 200 || !wabaResponse.data) {
                throw new Error(wabaResponse.message || t('integrations.whatsapp.errors.failed_to_get_waba'))
            }

            const wabaAccounts = wabaResponse.data.waba_accounts

            if (wabaAccounts.length === 0) {
                toast.error(t('integrations.whatsapp.errors.no_waba_found'), { duration: 3000 })
                return
            }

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
            toast.error(error.message || t('integrations.whatsapp.errors.failed_to_load_waba'), { duration: 3000 })
        } finally {
            setConnecting(false)
        }
    }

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
                toast.success(t('integrations.whatsapp.messages.connected_successfully'), {
                    description: t('integrations.whatsapp.messages.connected_to', { businessName: wabaAccount.business_name }),
                    duration: 3000
                })

                useConnectionStatusStore.getState().setWhatsAppConnectionStatus(true)
                setIsConnected(true)
                setSelectedWaba(wabaAccount)
                setConnecting(false)

                setTimeout(() => {
                    checkConnectionStatus()
                }, 1000)

            } else {
                throw new Error(result.message || t('integrations.whatsapp.errors.failed_to_connect'))
            }
        } catch (error: any) {
            console.error('Failed to select WABA and save credentials:', error)
            const errorMessage = error.response?.data?.message || error.message || t('integrations.whatsapp.errors.failed_to_connect_retry')
            toast.error(errorMessage, { duration: 3000 })
            throw error
        }
    }

    const handleDisconnect = async () => {
        try {
            setDisconnecting(true)

            await disconnectWhatsApp()

            toast.success(t('integrations.whatsapp.messages.disconnected_successfully'), { duration: 3000 })
            setIsConnected(false)
            setCredentials(null)
            setSelectedWaba(null)
            useConnectionStatusStore.getState().setWhatsAppConnectionStatus(false)
        } catch (error: any) {
            console.error('Failed to disconnect:', error)
            const errorMessage = error.response?.data?.message || t('integrations.whatsapp.errors.failed_to_disconnect')
            toast.error(errorMessage, { duration: 3000 })
        } finally {
            setDisconnecting(false)
        }
    }

    return (
        <>
            <IntegrationCard
                name={t('integrations.whatsapp.name')}
                icon={<img
                    src={WhatsAppIcon}
                    alt="WhatsApp"
                    className="w-10 h-10"
                />}
                description={
                    <>
                        {t('integrations.whatsapp.description.part1')}{" "}
                        <b>{t('integrations.whatsapp.description.customers_count')}</b>{" "}
                        {t('integrations.whatsapp.description.part2')}{" "}
                        <a
                            href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started"
                            target="_blank"
                            className="text-blue-600 hover:underline"
                        >
                            {t('common.learn_more')}
                        </a>
                        {selectedWaba && (
                            <div className="mt-2 text-sm text-muted-foreground">
                                <span>{t('integrations.whatsapp.connected_to')}:</span> <span className="font-medium">{selectedWaba.business_name}</span>
                                <button
                                    onClick={handleSwitchWaba}
                                    className="text-blue-600 hover:underline text-sm mt-2"
                                    disabled={connecting}
                                >
                                    {t('integrations.whatsapp.switch_account')}
                                </button>
                            </div>
                        )}
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                onConnect={handleFacebookLogin}
                onDisconnect={handleDisconnect}
                isConnecting={connecting}
                isDisconnecting={disconnecting}
                integrationId="whatsapp"
            />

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
    const { t } = useTranslation()
    const [isConnected, setIsConnected] = useState(false)
    const [loading, setLoading] = useState(true)
    const [isConnecting, setConnecting] = useState(false)
    const [isDisconnecting, setDisconnecting] = useState(false)
    const [config, setConfig] = useState(null)
    const [open, setOpen] = useState(false)
    const [viewOpen, setViewOpen] = useState(false)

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
                name={t('integrations.twilio.name')}
                icon={<img src={TwilioIcon} alt="Twilio" className="w-10 h-10" />}
                description={
                    <>
                        {t('integrations.twilio.description.part1')}{" "}
                        <b>{t('integrations.twilio.description.customers_count')}</b>{" "}
                        {t('integrations.twilio.description.part2')}
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                onConnect={() => setOpen(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                integrationId="twilio"
            />
            <ConnectTwilio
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

export function OpenAIConnect() {
    const { t } = useTranslation()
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
                useConnectionStatusStore.getState().setOpenAIConnectionStatus(true)
            } else {
                useConnectionStatusStore.getState().setOpenAIConnectionStatus(false)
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
                name={t('integrations.openai.name')}
                icon={<img src={OpenAIIcon} alt="OpenAI" className="w-10 h-10" />}
                description={
                    <>
                        {t('integrations.openai.description.part1')}{" "}
                        <b>{t('integrations.openai.description.ai_workflows')}</b>
                        {t('integrations.openai.description.part2')}
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                onConnect={() => handleConnect(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                integrationId="openai"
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
    const { t } = useTranslation()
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
                useConnectionStatusStore.getState().setGeminiConnectionStatus(true)
            } else {
                setIsConnected(false)
                useConnectionStatusStore.getState().setGeminiConnectionStatus(false)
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
                name={t('integrations.gemini.name')}
                icon={<img src={GeminiIcon} alt="Gemini" className="w-10 h-10" />}
                description={
                    <>
                        {t('integrations.gemini.description.part1')}{" "}
                        <b>{t('integrations.gemini.description.ai_workflows')}</b>
                        {t('integrations.gemini.description.part2')}
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                onConnect={() => handleConnect(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                integrationId="gemini"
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
    const { t } = useTranslation()
    const [isConnected, setIsConnected] = useState(false)
    const [loading, setLoading] = useState(true)
    const [isConnecting, setConnecting] = useState(false)
    const [isDisconnecting, setDisconnecting] = useState(false)
    const [config, setConfig] = useState(null)
    const [open, setOpen] = useState(false)
    const [viewOpen, setViewOpen] = useState(false)

    const fetchSendGridDetails = async () => {
        try {
            const sendgridDetails = await getSendGridDetails()
            if (sendgridDetails) {
                setIsConnected(true)
                setConfig(sendgridDetails)
                useConnectionStatusStore.getState().setSendGridConnectionStatus(true)
            } else {
                useConnectionStatusStore.getState().setSendGridConnectionStatus(false)
                setIsConnected(false)
            }
        } catch (error) {
            console.error("Error fetching SendGrid details:", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchSendGridDetails()
    }, [isConnecting, isDisconnecting])

    return (
        <>
            <IntegrationCard
                name={t('integrations.sendgrid.name')}
                icon={<img src={SendGridIcon} alt="SendGrid" className="w-10 h-10" />}
                description={t('integrations.sendgrid.description')}
                isConnected={isConnected}
                isLoading={loading}
                onConnect={() => setOpen(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                integrationId="sendgrid"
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
    )
}

export function GoogleMeetConnect() {
    const { t } = useTranslation()
    const [accounts, setAccounts] = useState<Account[]>([])
    const [loading, setLoading] = useState(true)
    const [connecting, setConnecting] = useState(false)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
    const [disconnectLoading, setDisconnectLoading] = useState(false)
    const [signOutAllOpen, setSignOutAllOpen] = useState(false)
    const [signOutAllLoading, setSignOutAllLoading] = useState(false)
    const [switching, _setSwitching] = useState(false)
    const lastMessageTime = useRef<number>(0)

    const hasAccounts = accounts.length > 0
    const activeAccount = accounts.find(acc => acc.isActive === 1)

    const fetchAccounts = async () => {
        try {
            const data = await getGoogleCalendarAccounts()
            // Map GoogleCalendarAccount to Account interface
            const formatted: Account[] = data.map((acc: GoogleCalendarAccount) => ({
                id: acc.id,
                name: acc.name || acc.email, // Fallback to email if name is null
                email: acc.email,
                image: acc.image,
                isActive: acc.is_default ? 1 : 0,
            }))
            setAccounts(formatted)
        } catch (error) {
            console.error("Failed to fetch Google Meet accounts", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAccounts()

        const handleMessage = (event: MessageEvent): void => {
            if (event.data === 'google_calendar_connected') {
                const now = Date.now()
                if (now - lastMessageTime.current < 1000) return
                lastMessageTime.current = now

                // Refresh accounts on success message
                fetchAccounts()
                toast.success(t('integrations.common.connected_successfully'), { duration: 3000 })
            }
        }

        window.addEventListener('message', handleMessage)

        return () => {
            window.removeEventListener('message', handleMessage)
        }
    }, [])

    const handleConnect = async () => {
        setConnecting(true)
        try {
            const response = await createGoogleCalendarIntegration()
            if (response) {
                const url = response.url || response
                openPopup(url, 'google_meet_auth')
            }
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.connection_failed'), { duration: 3000 })
        } finally {
            setConnecting(false)
        }
    }

    const handleDisconnect = async () => {
        if (!selectedAccount) return

        try {
            setDisconnectLoading(true)
            await disconnectGoogleCalendarAccount(selectedAccount.id)
            toast.success(t('integrations.common.disconnected_successfully'), { duration: 3000 })
            setConfirmOpen(false)
            setSelectedAccount(null)
            await fetchAccounts()
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.disconnection_failed'), { duration: 3000 })
        } finally {
            setDisconnectLoading(false)
        }
    }

    const handleSignOutAll = async () => {
        try {
            setSignOutAllLoading(true)
            await disconnectAllGoogleCalendarAccounts()
            setAccounts([])
            setSignOutAllOpen(false)
            toast.success(t('integrations.common.disconnected_all_successfully'), { duration: 3000 })
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.failed_sign_out_all'), { duration: 3000 })
        } finally {
            setSignOutAllLoading(false)
        }
    }

    return (
        <>
            <IntegrationCard
                name={t('integrations.google_meet.name')}
                icon={<img src={GmeetIcon} alt="Gmeet" className="w-10 h-10" />}
                description={
                    activeAccount
                        ? t('software_integration.connected_to_account', { account: activeAccount.email })
                        : t('integrations.google_meet.description')
                }
                isConnected={hasAccounts}
                isLoading={loading}
                isConnecting={connecting}
                onConnect={handleConnect}
                integrationId="google_meet"
                connectedCount={accounts.length}
                customAction={hasAccounts ? (
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="secondary"
                                disabled={switching}
                                className="w-full h-10 font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 flex items-center justify-center gap-2 shadow-none border-0"
                            >
                                <Settings className="w-4 h-4 mr-2" />
                                {switching
                                    ? t("software_integration.gmail_outlook.switching")
                                    : t("integrations.common.manage_integration") || "Manage Integration"}
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent align="start" className="p-0 w-[400px] rounded-xl">
                            {loading ? (
                                <AccountListSkeleton />
                            ) : (
                                <AccountList
                                    accounts={accounts}
                                    onActivate={async (acc) => {
                                        _setSwitching(true)
                                        toast.loading(t('software_integration.gmail_outlook.switch_account'), { id: "switch" })
                                        try {
                                            await setDefaultGoogleCalendarAccount(acc.id)
                                            await fetchAccounts()
                                            toast.success(t('software_integration.gmail_outlook.account_switched'), { id: "switch", duration: 3000 })
                                        } catch (error) {
                                            console.error(error)
                                            toast.error(t('integrations.connection_failed'), { id: "switch", duration: 3000 })
                                        } finally {
                                            _setSwitching(false)
                                        }
                                    }}
                                    onDisconnect={(acc) => {
                                        setSelectedAccount(acc)
                                        setConfirmOpen(true)
                                    }}
                                    onAddAccount={handleConnect}
                                    onSignOutAll={() => setSignOutAllOpen(true)}
                                />
                            )}
                        </PopoverContent>
                    </Popover>
                ) : null}
            />

            <DisconnectConfirmDialog
                open={confirmOpen}
                email={selectedAccount?.email ?? null}
                loading={disconnectLoading}
                onCancel={() => {
                    setConfirmOpen(false)
                    setSelectedAccount(null)
                }}
                onConfirm={handleDisconnect}
            />

            <SignOutAllConfirmDialog
                open={signOutAllOpen}
                loading={signOutAllLoading}
                onCancel={() => setSignOutAllOpen(false)}
                onConfirm={handleSignOutAll}
            />
        </>
    )
}

export function TeamsConnect() {
    const { t } = useTranslation()
    const [accounts, setAccounts] = useState<Account[]>([])
    const [loading, setLoading] = useState(true)
    const [connecting, setConnecting] = useState(false)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
    const [disconnectLoading, setDisconnectLoading] = useState(false)
    const [signOutAllOpen, setSignOutAllOpen] = useState(false)
    const [signOutAllLoading, setSignOutAllLoading] = useState(false)
    const [switching, _setSwitching] = useState(false)
    const lastMessageTime = useRef<number>(0)

    const hasAccounts = accounts.length > 0
    const activeAccount = accounts.find(acc => acc.isActive === 1)

    const fetchAccounts = async () => {
        try {
            const data = await getOutlookCalendarAccounts()
            const formatted: Account[] = data.map((acc: OutlookCalendarAccount) => ({
                id: acc.id,
                name: acc.name || acc.email,
                email: acc.email,
                isActive: acc.is_default ? 1 : 0,
            }))
            setAccounts(formatted)
        } catch (error) {
            console.error("Failed to fetch Teams accounts", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAccounts()

        const handleMessage = (event: MessageEvent): void => {
            if (event.data === 'outlook_calendar_connected') {
                const now = Date.now()
                if (now - lastMessageTime.current < 1000) return
                lastMessageTime.current = now

                fetchAccounts()
                toast.success(t('integrations.common.connected_successfully'), { duration: 3000 })
            }
        }

        window.addEventListener('message', handleMessage)
        return () => window.removeEventListener('message', handleMessage)
    }, [])

    const handleConnect = async () => {
        setConnecting(true)
        try {
            const response = await createOutlookCalendarIntegration()
            if (response) {
                const url = response.url || response
                openPopup(url, 'outlook_calendar_auth')
            }
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.connection_failed'), { duration: 3000 })
        } finally {
            setConnecting(false)
        }
    }

    const handleDisconnect = async () => {
        if (!selectedAccount) return

        try {
            setDisconnectLoading(true)
            await disconnectOutlookCalendarAccount(selectedAccount.id)
            toast.success(t('integrations.common.disconnected_successfully'), { duration: 3000 })
            setConfirmOpen(false)
            setSelectedAccount(null)
            await fetchAccounts()
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.disconnection_failed'), { duration: 3000 })
        } finally {
            setDisconnectLoading(false)
        }
    }

    const handleSignOutAll = async () => {
        try {
            setSignOutAllLoading(true)
            await disconnectAllOutlookCalendarAccounts()
            setAccounts([])
            setSignOutAllOpen(false)
            toast.success(t('integrations.common.disconnected_all_successfully'), { duration: 3000 })
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.failed_sign_out_all'), { duration: 3000 })
        } finally {
            setSignOutAllLoading(false)
        }
    }

    return (
        <>
            <IntegrationCard
                name={t('integrations.teams.name')}
                icon={<img src={TeamsIcon} alt="Teams" className="w-10 h-10" />}
                description={
                    activeAccount
                        ? t('software_integration.connected_to_account', { account: activeAccount.email })
                        : t('integrations.teams.description')
                }
                isConnected={hasAccounts}
                isLoading={loading}
                isConnecting={connecting}
                onConnect={handleConnect}
                integrationId="teams"
                connectedCount={accounts.length}
                customAction={hasAccounts ? (
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="secondary"
                                disabled={switching}
                                className="w-full h-10 font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 flex items-center justify-center gap-2 shadow-none border-0"
                            >
                                <Settings className="w-4 h-4 mr-2" />
                                {switching
                                    ? t("software_integration.gmail_outlook.switching")
                                    : t("integrations.common.manage_integration") || "Manage Integration"}
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent align="start" className="p-0 w-[400px] rounded-xl">
                            {loading ? (
                                <AccountListSkeleton />
                            ) : (
                                <AccountList
                                    accounts={accounts}
                                    onActivate={async (acc) => {
                                        _setSwitching(true)
                                        toast.loading(t('software_integration.gmail_outlook.switch_account'), { id: "switch" })
                                        try {
                                            await setDefaultOutlookCalendarAccount(acc.id)
                                            await fetchAccounts()
                                            toast.success(t('software_integration.gmail_outlook.account_switched'), { id: "switch", duration: 3000 })
                                        } catch (error) {
                                            console.error(error)
                                            toast.error(t('integrations.connection_failed'), { id: "switch", duration: 3000 })
                                        } finally {
                                            _setSwitching(false)
                                        }
                                    }}
                                    onDisconnect={(acc) => {
                                        setSelectedAccount(acc)
                                        setConfirmOpen(true)
                                    }}
                                    onAddAccount={handleConnect}
                                    onSignOutAll={() => setSignOutAllOpen(true)}
                                />
                            )}
                        </PopoverContent>
                    </Popover>
                ) : null}
            />

            <DisconnectConfirmDialog
                open={confirmOpen}
                email={selectedAccount?.email ?? null}
                loading={disconnectLoading}
                onCancel={() => {
                    setConfirmOpen(false)
                    setSelectedAccount(null)
                }}
                onConfirm={handleDisconnect}
            />

            <SignOutAllConfirmDialog
                open={signOutAllOpen}
                loading={signOutAllLoading}
                onCancel={() => setSignOutAllOpen(false)}
                onConfirm={handleSignOutAll}
            />
        </>
    )
}

export function GoogleMapsConnectWrapper() {
    return <GoogleMapsConnect />
}

export function SlackConnect() {
    const { t } = useTranslation()
    const [accounts, setAccounts] = useState<Account[]>([])
    const [loading, setLoading] = useState(true)
    const [connecting, setConnecting] = useState(false)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
    const [disconnectLoading, setDisconnectLoading] = useState(false)
    const [signOutAllOpen, setSignOutAllOpen] = useState(false)
    const [signOutAllLoading, setSignOutAllLoading] = useState(false)
    const [switching, _setSwitching] = useState(false)
    const lastMessageTime = useRef<number>(0)

    const hasAccounts = accounts.length > 0
    const activeAccount = accounts.find(acc => acc.isActive === 1)

    const fetchAccounts = async () => {
        try {
            const data = await getSlackAccounts()
            // Map SlackAccount to Account interface
            const formatted: Account[] = data.map((acc: SlackAccount) => ({
                id: acc.id,
                name: acc.name || acc.email,
                email: acc.email,
                image: acc.image,
                isActive: acc.is_default ? 1 : 0,
            }))
            setAccounts(formatted)
        } catch (error) {
            console.error("Failed to fetch Slack accounts", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAccounts()

        const handleMessage = (event: MessageEvent): void => {
            if (event.data === 'slack_connected') {
                const now = Date.now()
                if (now - lastMessageTime.current < 1000) return
                lastMessageTime.current = now

                fetchAccounts()
                toast.success(t('integrations.common.connected_successfully'), { duration: 3000 })
            }
        }

        window.addEventListener('message', handleMessage)

        return () => {
            window.removeEventListener('message', handleMessage)
        }
    }, [])

    const handleConnect = async () => {
        setConnecting(true)
        try {
            const response = await createSlackIntegration()
            if (response) {
                const url = response.url || response
                openPopup(url, 'slack_auth')
            }
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.connection_failed'), { duration: 3000 })
        } finally {
            setConnecting(false)
        }
    }

    const handleDisconnect = async () => {
        if (!selectedAccount) return

        try {
            setDisconnectLoading(true)
            await disconnectSlackAccount(selectedAccount.id)
            toast.success(t('integrations.common.disconnected_successfully'), { duration: 3000 })
            setConfirmOpen(false)
            setSelectedAccount(null)
            await fetchAccounts()
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.disconnection_failed'), { duration: 3000 })
        } finally {
            setDisconnectLoading(false)
        }
    }

    const handleSignOutAll = async () => {
        try {
            setSignOutAllLoading(true)
            await disconnectAllSlackAccounts()
            setAccounts([])
            setSignOutAllOpen(false)
            toast.success(t('integrations.common.disconnected_all_successfully'), { duration: 3000 })
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.failed_sign_out_all'), { duration: 3000 })
        } finally {
            setSignOutAllLoading(false)
        }
    }

    return (
        <>
            <IntegrationCard
                name={t('integrations.slack.name')}
                icon={<img src={SlackIcon} alt="Slack" className="w-10 h-10" />}
                description={
                    activeAccount
                        ? t('software_integration.connected_to_account', { account: activeAccount.email })
                        : t('integrations.slack.description')
                }
                isConnected={hasAccounts}
                isLoading={loading}
                isConnecting={connecting}
                onConnect={handleConnect}
                integrationId="slack"
                connectedCount={accounts.length}
                customAction={hasAccounts ? (
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="secondary"
                                disabled={switching}
                                className="w-full h-10 font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 flex items-center justify-center gap-2 shadow-none border-0"
                            >
                                <Settings className="w-4 h-4 mr-2" />
                                {switching
                                    ? t("software_integration.gmail_outlook.switching")
                                    : t("integrations.common.manage_integration") || "Manage Integration"}
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent align="start" className="p-0 w-[400px] rounded-xl">
                            {loading ? (
                                <AccountListSkeleton />
                            ) : (
                                <AccountList
                                    accounts={accounts}
                                    onActivate={async (acc) => {
                                        _setSwitching(true)
                                        toast.loading(t('software_integration.gmail_outlook.switch_account'), { id: "switch" })
                                        try {
                                            await setDefaultSlackAccount(acc.id)
                                            await fetchAccounts()
                                            toast.success(t('software_integration.gmail_outlook.account_switched'), { id: "switch", duration: 3000 });
                                        } catch (error) {
                                            console.error(error)
                                            toast.error(t('integrations.connection_failed'), { id: "switch", duration: 3000 });
                                        } finally {
                                            _setSwitching(false)
                                        }
                                    }}
                                    onDisconnect={(acc) => {
                                        setSelectedAccount(acc)
                                        setConfirmOpen(true)
                                    }}
                                    onAddAccount={handleConnect}
                                    onSignOutAll={() => setSignOutAllOpen(true)}
                                />
                            )}
                        </PopoverContent>
                    </Popover>
                ) : null}
            />

            <DisconnectConfirmDialog
                open={confirmOpen}
                email={selectedAccount?.email ?? null}
                loading={disconnectLoading}
                onCancel={() => {
                    setConfirmOpen(false)
                    setSelectedAccount(null)
                }}
                onConfirm={handleDisconnect}
            />

            <SignOutAllConfirmDialog
                open={signOutAllOpen}
                loading={signOutAllLoading}
                onCancel={() => setSignOutAllOpen(false)}
                onConfirm={handleSignOutAll}
            />
        </>
    )
}

export function ZoomConnect() {
    const { t } = useTranslation()
    const [accounts, setAccounts] = useState<Account[]>([])
    const [loading, setLoading] = useState(true)
    const [connecting, setConnecting] = useState(false)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
    const [disconnectLoading, setDisconnectLoading] = useState(false)
    const [signOutAllOpen, setSignOutAllOpen] = useState(false)
    const [signOutAllLoading, setSignOutAllLoading] = useState(false)
    const [switching, _setSwitching] = useState(false)
    const lastMessageTime = useRef<number>(0)

    const hasAccounts = accounts.length > 0
    const activeAccount = accounts.find(acc => acc.isActive === 1)

    const fetchAccounts = async () => {
        try {
            const data = await getZoomAccounts()
            // Map ZoomAccount to Account interface
            const formatted: Account[] = data.map((acc: ZoomAccount) => ({
                id: acc.id,
                name: acc.name || acc.email,
                email: acc.email,
                isActive: acc.is_default ? 1 : 0,
            }))
            setAccounts(formatted)
        } catch (error) {
            console.error("Failed to fetch Zoom accounts", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAccounts()

        const handleMessage = (event: MessageEvent): void => {
            if (event.data === 'zoom_connected') {
                const now = Date.now()
                if (now - lastMessageTime.current < 1000) return
                lastMessageTime.current = now

                fetchAccounts()
                toast.success(t('integrations.common.connected_successfully'), { duration: 3000 })
            }
        }

        window.addEventListener('message', handleMessage)

        return () => {
            window.removeEventListener('message', handleMessage)
        }
    }, [])

    const handleConnect = async () => {
        setConnecting(true)
        try {
            const response = await createZoomIntegration()
            if (response) {
                const url = response.url || response
                openPopup(url, 'zoom_auth')
            }
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.connection_failed'), { duration: 3000 })
        } finally {
            setConnecting(false)
        }
    }

    const handleDisconnect = async () => {
        if (!selectedAccount) return

        try {
            setDisconnectLoading(true)
            await disconnectZoomAccount(selectedAccount.id)
            toast.success(t('integrations.common.disconnected_successfully'), { duration: 3000 })
            setConfirmOpen(false)
            setSelectedAccount(null)
            await fetchAccounts()
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.disconnection_failed'), { duration: 3000 })
        } finally {
            setDisconnectLoading(false)
        }
    }

    const handleSignOutAll = async () => {
        try {
            setSignOutAllLoading(true)
            await disconnectAllZoomAccounts()
            setAccounts([])
            setSignOutAllOpen(false)
            toast.success(t('integrations.common.disconnected_all_successfully'), { duration: 3000 })
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.failed_sign_out_all'), { duration: 3000 })
        } finally {
            setSignOutAllLoading(false)
        }
    }

    return (
        <>
            <IntegrationCard
                name={t('integrations.zoom.name')}
                icon={<img src={ZoomIcon} alt="Zoom" className="w-10 h-10" />}
                description={
                    activeAccount
                        ? t('software_integration.connected_to_account', { account: activeAccount.email })
                        : t('integrations.zoom.description')
                }
                isConnected={hasAccounts}
                isLoading={loading}
                isConnecting={connecting}
                onConnect={handleConnect}
                integrationId="zoom"
                connectedCount={accounts.length}
                customAction={hasAccounts ? (
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="secondary"
                                disabled={switching}
                                className="w-full h-10 font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 flex items-center justify-center gap-2 shadow-none border-0"
                            >
                                <Settings className="w-4 h-4 mr-2" />
                                {switching
                                    ? t("software_integration.gmail_outlook.switching")
                                    : t("integrations.common.manage_integration") || "Manage Integration"}
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent align="start" className="p-0 w-[400px] rounded-xl">
                            {loading ? (
                                <AccountListSkeleton />
                            ) : (
                                <AccountList
                                    accounts={accounts}
                                    onActivate={async (acc) => {
                                        _setSwitching(true)
                                        toast.loading(t('software_integration.gmail_outlook.switch_account'), { id: "switch" })
                                        try {
                                            await setDefaultZoomAccount(acc.id)
                                            await fetchAccounts()
                                            toast.success(t('software_integration.gmail_outlook.account_switched'), { id: "switch", duration: 3000 });
                                        } catch (error) {
                                            console.error(error)
                                            toast.error(t('integrations.connection_failed'), { id: "switch", duration: 3000 });
                                        } finally {
                                            _setSwitching(false)
                                        }
                                    }}
                                    onDisconnect={(acc) => {
                                        setSelectedAccount(acc)
                                        setConfirmOpen(true)
                                    }}
                                    onAddAccount={handleConnect}
                                    onSignOutAll={() => setSignOutAllOpen(true)}
                                />
                            )}
                        </PopoverContent>
                    </Popover>
                ) : null}
            />

            <DisconnectConfirmDialog
                open={confirmOpen}
                email={selectedAccount?.email ?? null}
                loading={disconnectLoading}
                onCancel={() => {
                    setConfirmOpen(false)
                    setSelectedAccount(null)
                }}
                onConfirm={handleDisconnect}
            />

            <SignOutAllConfirmDialog
                open={signOutAllOpen}
                loading={signOutAllLoading}
                onCancel={() => setSignOutAllOpen(false)}
                onConfirm={handleSignOutAll}
            />
        </>
    )
}


export function GoogleDriveConnect() {
    const { t } = useTranslation()
    const [accounts, setAccounts] = useState<Account[]>([])
    const [loading, setLoading] = useState(true)
    const [connecting, setConnecting] = useState(false)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
    const [disconnectLoading, setDisconnectLoading] = useState(false)
    const [signOutAllOpen, setSignOutAllOpen] = useState(false)
    const [signOutAllLoading, setSignOutAllLoading] = useState(false)
    const [switching, _setSwitching] = useState(false)
    const lastMessageTime = useRef<number>(0)

    const hasAccounts = accounts.length > 0
    const activeAccount = accounts.find(acc => acc.isActive === 1)

    const fetchAccounts = async () => {
        try {
            const data = await getGoogleDriveStatus()
            // Assume the API returns accounts in the same format if multi-account is supported
            // or map the single status to an accounts array
            if (data.status === 'connected') {
                const acc: Account = {
                    id: 1, // Fallback ID
                    name: data.email || "Google Drive Account",
                    email: data.email || "",
                    isActive: 1,
                }
                setAccounts([acc])
            } else {
                setAccounts([])
            }
        } catch (error) {
            console.error("Failed to fetch Google Drive status", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAccounts()

        // Check for success params in URL (for cases where popup redirects parent or no popup used)
        const urlParams = new URLSearchParams(window.location.search)
        if (urlParams.get('status') === 'success' && (urlParams.get('integration') === 'google_drive' || urlParams.get('integration') === 'google-drive')) {
            toast.success(t('integrations.common.connected_successfully') || "Account connected successfully", { duration: 3000 })
            // Clean up the URL
            window.history.replaceState({}, '', window.location.pathname)
        }

        const handleMessage = (event: MessageEvent): void => {
            if (event.data === 'google_drive_connected') {
                const now = Date.now()
                if (now - lastMessageTime.current < 1000) return
                lastMessageTime.current = now

                fetchAccounts()
                toast.success(t('integrations.common.connected_successfully') || "Account connected successfully", { duration: 3000 })
                setConnecting(false)
            }
        }

        window.addEventListener('message', handleMessage)
        return () => window.removeEventListener('message', handleMessage)
    }, [])

    const handleConnect = async () => {
        setConnecting(true)
        try {
            const data = await getGoogleDriveStatus({ from: 'integrations' })
            if (data.status === 'auth_url' || data.url) {
                const url = new URL(data.url)
                url.searchParams.set('from', 'integrations')
                openPopup(url.toString(), 'google_drive_auth')
            } else if (data.status === 'connected') {
                await fetchAccounts()
                toast.success(t('integrations.common.connected_successfully') || "Account connected successfully", { duration: 3000 })
            }
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.connection_failed'), { duration: 3000 })
        } finally {
            setConnecting(false)
        }
    }

    const handleDisconnect = async () => {
        setDisconnectLoading(true)
        try {
            await disconnectGoogleDrive()
            toast.success(t('integrations.common.disconnected_successfully'), { duration: 3000 })
            setConfirmOpen(false)
            setSelectedAccount(null)
            await fetchAccounts()
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.disconnection_failed'), { duration: 3000 })
        } finally {
            setDisconnectLoading(false)
        }
    }

    const handleSignOutAll = async () => {
        try {
            setSignOutAllLoading(true)
            await disconnectGoogleDrive() // Assuming same for all if single
            setAccounts([])
            setSignOutAllOpen(false)
            toast.success(t('integrations.common.disconnected_all_successfully'), { duration: 3000 })
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.failed_sign_out_all'), { duration: 3000 })
        } finally {
            setSignOutAllLoading(false)
        }
    }

    return (
        <>
            <IntegrationCard
                name="Google Drive"
                icon={<img src={DriveIcon} alt="Google Drive" className="w-10 h-10" />}
                description={
                    activeAccount
                        ? t('software_integration.connected_to_account', { account: activeAccount.email })
                        : "Access and manage your Google Drive files directly from the CRM."
                }
                isConnected={hasAccounts}
                isLoading={loading}
                isConnecting={connecting}
                onConnect={handleConnect}
                integrationId="google_drive"
                connectedCount={accounts.length}
                customAction={hasAccounts ? (
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="secondary"
                                disabled={switching}
                                className="w-full h-10 font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 flex items-center justify-center gap-2 shadow-none border-0"
                            >
                                <Settings className="w-4 h-4 mr-2" />
                                {switching
                                    ? t("software_integration.gmail_outlook.switching")
                                    : t("integrations.common.manage_integration") || "Manage Integration"}
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent align="start" className="p-0 w-[400px] rounded-xl">
                            {loading ? (
                                <AccountListSkeleton />
                            ) : (
                                <AccountList
                                    accounts={accounts}
                                    onActivate={async () => {
                                        // Google Drive usually doesn't have "switch account" in the same way as Calendar 
                                        // but we keep the structure for consistency
                                        toast.info("Switching accounts is not yet implemented for Google Drive")
                                    }}
                                    onDisconnect={(acc) => {
                                        setSelectedAccount(acc)
                                        setConfirmOpen(true)
                                    }}
                                    onAddAccount={handleConnect}
                                    onSignOutAll={() => setSignOutAllOpen(true)}
                                    hideFooter={true}
                                />
                            )}
                        </PopoverContent>
                    </Popover>
                ) : null}
            />

            <DisconnectConfirmDialog
                open={confirmOpen}
                email={selectedAccount?.email ?? null}
                loading={disconnectLoading}
                onCancel={() => {
                    setConfirmOpen(false)
                    setSelectedAccount(null)
                }}
                onConfirm={handleDisconnect}
            />

            <SignOutAllConfirmDialog
                open={signOutAllOpen}
                loading={signOutAllLoading}
                onCancel={() => setSignOutAllOpen(false)}
                onConfirm={handleSignOutAll}
            />
        </>
    )
}


export function DropboxConnect() {
    const { t } = useTranslation()
    const [accounts, setAccounts] = useState<Account[]>([])
    const [loading, setLoading] = useState(true)
    const [connecting, setConnecting] = useState(false)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
    const [disconnectLoading, setDisconnectLoading] = useState(false)
    const [signOutAllOpen, setSignOutAllOpen] = useState(false)
    const [signOutAllLoading, setSignOutAllLoading] = useState(false)
    const [switching, _setSwitching] = useState(false)
    const lastMessageTime = useRef<number>(0)

    const hasAccounts = accounts.length > 0
    const activeAccount = accounts.find(acc => acc.isActive === 1)

    const fetchAccounts = async () => {
        try {
            const data = await getDropboxStatus()
            if (data.status === 'connected') {
                const acc: Account = {
                    id: 1,
                    name: data.email || "Dropbox Account",
                    email: data.email || "",
                    isActive: 1,
                }
                setAccounts([acc])
            } else {
                setAccounts([])
            }
        } catch (error) {
            console.error("Failed to fetch Dropbox status", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAccounts()

        // Check for success params in URL (for cases where popup redirects parent or no popup used)
        const urlParams = new URLSearchParams(window.location.search)
        if (urlParams.get('status') === 'success' && (urlParams.get('integration') === 'dropbox' || urlParams.get('integration') === 'dropbox-integration')) {
            toast.success(t('integrations.common.connected_successfully') || "Account connected successfully", { duration: 3000 })
            // Clean up the URL
            window.history.replaceState({}, '', window.location.pathname)
        }

        const handleMessage = (event: MessageEvent): void => {
            if (event.data === 'dropbox_connected') {
                const now = Date.now()
                if (now - lastMessageTime.current < 1000) return
                lastMessageTime.current = now

                fetchAccounts()
                toast.success(t('integrations.common.connected_successfully') || "Account connected successfully", { duration: 3000 })
                setConnecting(false)
            }
        }

        window.addEventListener('message', handleMessage)
        return () => window.removeEventListener('message', handleMessage)
    }, [])

    const handleConnect = async () => {
        setConnecting(true)
        try {
            const data = await getDropboxStatus({ from: 'integrations' })
            if (data.status === 'auth_url' || data.url) {
                const url = new URL(data.url)
                url.searchParams.set('from', 'integrations')
                openPopup(url.toString(), 'dropbox_auth')
            } else if (data.status === 'connected') {
                await fetchAccounts()
                toast.success(t('integrations.common.connected_successfully') || "Account connected successfully", { duration: 3000 })
            }
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.connection_failed'), { duration: 3000 })
        } finally {
            setConnecting(false)
        }
    }

    const handleDisconnect = async () => {
        setDisconnectLoading(true)
        try {
            await disconnectDropbox()
            toast.success(t('integrations.common.disconnected_successfully'), { duration: 3000 })
            setConfirmOpen(false)
            setSelectedAccount(null)
            await fetchAccounts()
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.disconnection_failed'), { duration: 3000 })
        } finally {
            setDisconnectLoading(false)
        }
    }

    const handleSignOutAll = async () => {
        try {
            setSignOutAllLoading(true)
            await disconnectDropbox()
            setAccounts([])
            setSignOutAllOpen(false)
            toast.success(t('integrations.common.disconnected_all_successfully'), { duration: 3000 })
        } catch (error) {
            console.error(error)
            toast.error(t('integrations.common.failed_sign_out_all'), { duration: 3000 })
        } finally {
            setSignOutAllLoading(false)
        }
    }

    return (
        <>
            <IntegrationCard
                name="Dropbox"
                icon={<img src={DropboxIcon} alt="Dropbox" className="w-10 h-10" />}
                description={
                    activeAccount
                        ? t('software_integration.connected_to_account', { account: activeAccount.email })
                        : "Access and manage your Dropbox files directly from the CRM."
                }
                isConnected={hasAccounts}
                isLoading={loading}
                isConnecting={connecting}
                onConnect={handleConnect}
                integrationId="dropbox"
                connectedCount={accounts.length}
                customAction={hasAccounts ? (
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="secondary"
                                disabled={switching}
                                className="w-full h-10 font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 flex items-center justify-center gap-2 shadow-none border-0"
                            >
                                <Settings className="w-4 h-4 mr-2" />
                                {switching
                                    ? t("software_integration.gmail_outlook.switching")
                                    : t("integrations.common.manage_integration") || "Manage Integration"}
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent align="start" className="p-0 w-[400px] rounded-xl">
                            {loading ? (
                                <AccountListSkeleton />
                            ) : (
                                <AccountList
                                    accounts={accounts}
                                    onActivate={async () => {
                                        toast.info("Switching accounts is not yet implemented for Dropbox")
                                    }}
                                    onDisconnect={(acc) => {
                                        setSelectedAccount(acc)
                                        setConfirmOpen(true)
                                    }}
                                    onAddAccount={handleConnect}
                                    onSignOutAll={() => setSignOutAllOpen(true)}
                                    hideFooter={true}
                                />
                            )}
                        </PopoverContent>
                    </Popover>
                ) : null}
            />

            <DisconnectConfirmDialog
                open={confirmOpen}
                email={selectedAccount?.email ?? null}
                loading={disconnectLoading}
                onCancel={() => {
                    setConfirmOpen(false)
                    setSelectedAccount(null)
                }}
                onConfirm={handleDisconnect}
            />

            <SignOutAllConfirmDialog
                open={signOutAllOpen}
                loading={signOutAllLoading}
                onCancel={() => setSignOutAllOpen(false)}
                onConfirm={handleSignOutAll}
            />
        </>
    )
}
