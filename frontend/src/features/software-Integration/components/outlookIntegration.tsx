import OutlookIcon from '@/assets/softwareIntegration/OutlookIcon.svg';
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
    getOutlookAuthUrl,
    getOutlookStatus,
    disconnectOutlook
} from "@/api/gmailoutlook";
import { Settings } from "lucide-react"
import { useTranslation } from "react-i18next";
import { activateEmail, disconnectSelectedAccount, getConnectedAccountsByProvider } from "@/api/emailApi";
import AccountList, { Account } from "@/features/email/AccountList";
import DisconnectConfirmDialog from "@/features/email/DisconnectConfirmDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AccountListSkeleton } from "@/features/email/AccountListSkeleton";
import SignOutAllConfirmDialog from "@/features/email/SignOutAllConfirmDialog";
import IntegrationCard from "./IntegrationCard";
import { Button } from "@/components/ui/button";


export default function OutlookIntegration() {
    const { t, i18n } = useTranslation();
    const [outlookStatus, setOutlookStatus] = useState<{ id: number | null } | null>(null);

    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
    const [disconnectLoading, setDisconnectLoading] = useState(false);
    const [signOutAllOpen, setSignOutAllOpen] = useState(false);
    const [signOutAllLoading, setSignOutAllLoading] = useState(false);
    const [switching, setSwitching] = useState(false);
    const hasAccounts = accounts.length > 0;

    const loadOutlookAccounts = useCallback(async () => {
        try {
            const list = await getConnectedAccountsByProvider("outlook", i18n.language);

            if (!list || list.length === 0) {
                setAccounts([]);
                return;
            }

            // Same logic as AccountSwitcher
            const sorted = [...list].sort(
                (a, b) => a.connection_order - b.connection_order
            );

            const formatted: Account[] = sorted.map((acc: any) => ({
                id: acc.id,
                name: acc.name,
                email: acc.connected_account,
                image: acc.image,
                isActive: acc.isActive,
            }));

            setAccounts(formatted);
        } catch (err) {
            console.error("Failed to load Outlook accounts", err);
        }
    }, [i18n.language]);


    const confirmDisconnect = async () => {
        if (!selectedAccount) return;

        try {
            setDisconnectLoading(true);
            await disconnectSelectedAccount(selectedAccount.email);
            toast.success("Account disconnected successfully", { duration: 3000 });
            setConfirmOpen(false);
            setSelectedAccount(null);
            await loadOutlookAccounts();
            await checkOutlookStatus();
        } catch (err) {
            console.error("Disconnect failed", err);
            toast.error("Failed to disconnect account", { duration: 3000 });
        } finally {
            setDisconnectLoading(false);
        }
    };

    const confirmSignOutAll = async () => {
        try {
            setSignOutAllLoading(true);
            await disconnectOutlook(); // backend signout-all for outlook
            setAccounts([]);
            toast.success("Signed out from all accounts", { duration: 3000 });
            setSignOutAllOpen(false);
        } catch (err) {
            console.error("Sign out all failed", err);
            toast.error("Failed to sign out", { duration: 3000 });
        } finally {
            setSignOutAllLoading(false);
        }
    };

    // Check Outlook integration status
    const checkOutlookStatus = useCallback(async () => {
        try {
            const statusData = await getOutlookStatus();
            setOutlookStatus({ id: statusData?.id ?? null });

        } catch (error: any) {
            console.error('Error checking Outlook status:', error);
            setOutlookStatus({ id: null });
        }
    }, []);

    const refreshOutlookData = useCallback(async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            await Promise.all([
                checkOutlookStatus(),
                loadOutlookAccounts()
            ]);
        } finally {
            if (showLoading) setLoading(false);
        }
    }, [checkOutlookStatus, loadOutlookAccounts]);

    // Initialize and handle callback
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const connected = urlParams.get('outlook');
        const email = urlParams.get('email');
        const error = urlParams.get('error');
        const provider = urlParams.get('provider');
        const outlookEmail = urlParams.get('outlook_email');
        const workEmail = urlParams.get('work_email');

        if (connected === 'connected' && email && (!provider || provider === 'outlook')) {
            toast.success(`${t('software_integration.gmail_outlook.connected')} (${email})`, { duration: 3000 });
            window.history.replaceState({}, document.title, window.location.pathname);
            refreshOutlookData(true);
        } else if (error && (!provider || provider === 'outlook')) {
            const errorMessages: Record<string, string> = {
                'token_exchange_failed': t('software_integration.gmail_outlook.connection_failed'),
                'profile_fetch_failed': t('software_integration.gmail_outlook.connection_failed'),
                'callback_failed': t('software_integration.gmail_outlook.connection_failed'),
                'email_mismatch': outlookEmail && workEmail
                    ? `${t('software_integration.gmail_outlook.email_mismatch')} (${outlookEmail}) ${t('software_integration.gmail_outlook.does_not_match')} (${workEmail}). ${t('software_integration.gmail_outlook.use_work_email')}`
                    : t('software_integration.gmail_outlook.email_mismatch_simple'),
            };

            setTimeout(() => {
                toast.info(errorMessages[error] || `${t('software_integration.gmail_outlook.outlook_connection_failed')}: ${error}`, { duration: 6000 });
                window.history.replaceState({}, document.title, window.location.pathname);
                refreshOutlookData(true);
            }, 2000);
        } else {
            refreshOutlookData(true);
        }
    }, [i18n.language]);


    // Outlook login handler - get OAuth URL and redirect
    const handleOutlookLogin = async () => {
        toast.loading("Opening Outlook login...", { id: "outlook-connect" });

        try {
            setConnecting(true);
            const authData = await getOutlookAuthUrl();
            window.open(authData.url, "_blank", "noopener,noreferrer");
            toast.success("Outlook login opened in new tab", { id: "outlook-connect", duration: 3000 });
        } catch (error: any) {
            toast.error("Outlook login failed", { duration: 3000 });
        } finally {
            setConnecting(false);
        }
    };

    return (
        <div>
            <IntegrationCard
                name={t('software_integration.gmail_outlook.outlook_title')}
                icon={<img src={OutlookIcon} alt="Outlook" className="w-10 h-10" />}
                description={
                    outlookStatus?.id
                        ? t('software_integration.gmail_outlook.connected_description', { title: t('software_integration.gmail_outlook.outlook_title') })
                        : t('software_integration.gmail_outlook.description')
                }
                isConnected={hasAccounts}
                isLoading={loading}
                isConnecting={connecting}
                onConnect={handleOutlookLogin}
                integrationId="outlook"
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
                                        setSwitching(true);
                                        toast.loading(t("software_integration.gmail_outlook.switch_account"), { id: "switch" });
                                        try {
                                            await activateEmail(acc.email);
                                            await loadOutlookAccounts();
                                            toast.success(`Switched to ${acc.email}`, { id: "switch", duration: 3000 });
                                        } catch {
                                            toast.error("Failed to switch account", { id: "switch" }), { duration: 3000 };
                                        } finally {
                                            setSwitching(false);
                                        }
                                    }}
                                    onDisconnect={(acc) => {
                                        setSelectedAccount(acc);
                                        setConfirmOpen(true);
                                    }}
                                    onAddAccount={handleOutlookLogin}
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
                    setConfirmOpen(false);
                    setSelectedAccount(null);
                }}
                onConfirm={confirmDisconnect}
            />

            <SignOutAllConfirmDialog
                open={signOutAllOpen}
                loading={signOutAllLoading}
                onCancel={() => setSignOutAllOpen(false)}
                onConfirm={confirmSignOutAll}
            />
        </div>
    );
}

