import { Mail } from "lucide-react"
import { useEffect, useState } from "react"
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

    return (
        <>
            <IntegrationCard
                name="SMTP & IMAP"
                icon={<Mail size={40} className="text-blue-500" />}
                description={
                    <>
                        Connect your custom email server via <b>IMAP</b> and <b>SMTP</b>. 
                        Useful for private email servers or providers not listed above.
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: isConnected 
                        ? (accounts.length === 1 ? (accounts[0].email || accounts[0].mail_from_address) : `${accounts.length} Accounts Connected`)
                        : "No Accounts",
                    status: isConnected ? "active" : "inactive",
                }}
                onConnect={() => setOpen(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                expiryDate=""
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
