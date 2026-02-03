import { Mail } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import IntegrationCard from "./IntegrationCard"
import { ConnectIMAPSMTP } from "../dialogs/ConnectIMAPSMTP"
import { EmailSettingsPayload, getEmailSettings } from "@/api/imapSmtp"

export function IMAPSMTPConnect() {
    const [loading, setLoading] = useState(true)
    const [isConnecting, setConnecting] = useState(false)
    const [isDisconnecting, setDisconnecting] = useState(false)
    const [accounts, setAccounts] = useState<EmailSettingsPayload[]>([])
    const [open, setOpen] = useState(false)
    const [viewOpen, setViewOpen] = useState(false)

    const fetchSettings = async () => {
        setLoading(true)
        try {
            const response = await getEmailSettings()
            if (response.success && response.data.custom_integrations) {
                setAccounts(response.data.custom_integrations)
            } else {
                setAccounts([])
            }
        } catch (_error) {
            setAccounts([])
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchSettings()
    }, [])

    const isConnected = accounts.length > 0;

    const { t } = useTranslation()

    return (
        <>
            <IntegrationCard
                name={t('integrations.imap_smtp.name')}
                icon={<Mail size={40} className="text-blue-500" />}
                description={t('integrations.imap_smtp.description')}
                isConnected={isConnected}
                isLoading={loading}
                onConnect={() => setOpen(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                integrationId="imap_smtp"
            />

            <ConnectIMAPSMTP
                accounts={accounts}
                open={open}
                setOpen={setOpen}
                setViewOpen={setViewOpen}
                viewOpen={viewOpen}
                setConnecting={setConnecting}
                setDisconnecting={setDisconnecting}
                refreshData={fetchSettings}
            />
        </>
    )
}
