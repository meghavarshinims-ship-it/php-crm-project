import GmailIcon from '@/assets/softwareIntegration/GmailIcon.svg'
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import {
    getGmailAuthUrl,
    getGmailStatus,
    disconnectGmail,
    type GmailStatusResponse
} from "@/api/gmailoutlook"
import { Settings } from "lucide-react"
import { useTranslation } from "react-i18next"
import { activateEmail, disconnectSelectedAccount, getConnectedAccountsByProvider } from "@/api/emailApi"
import DisconnectConfirmDialog from "@/features/email/DisconnectConfirmDialog"
import AccountList, { Account } from "@/features/email/AccountList"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { AccountListSkeleton } from "@/features/email/AccountListSkeleton"
import SignOutAllConfirmDialog from "@/features/email/SignOutAllConfirmDialog"
import IntegrationCard from "./IntegrationCard"
import { Button } from "@/components/ui/button"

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


export default function EmailIntegration() {
    const { t, i18n } = useTranslation();
    const [gmailStatus, setGmailStatus] = useState<GmailStatusResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [gmailConnecting, setGmailConnecting] = useState(false)
    const [accounts, setAccounts] = useState<Account[]>([]);
    const rawUserData = localStorage.getItem('user_data');
    const userData = rawUserData ? JSON.parse(rawUserData) : { id: 0 };
    const currentEmployeeId = userData.id;
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
    const [disconnectLoading, setDisconnectLoading] = useState(false);
    const [signOutAllOpen, setSignOutAllOpen] = useState(false);
    const [signOutAllLoading, setSignOutAllLoading] = useState(false);
    const [switching, setSwitching] = useState(false);

    const loadGmailAccounts = useCallback(async () => {
        try {
            const list = await getConnectedAccountsByProvider("gmail", i18n.language);

            if (!list || list.length === 0) {
                setAccounts([]);
                return;
            }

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
            console.error("Failed to load Gmail accounts", err);
        }
    }, [i18n.language]);

    // Check Gmail integration status
    const checkGmailStatus = useCallback(async () => {
        try {
            const statusData = await getGmailStatus(currentEmployeeId);
            setGmailStatus(statusData);
        } catch (error: any) {
            console.error('Error checking Gmail status:', error);
            // If employee not found or other errors, set disconnected state
            setGmailStatus({
                employee_id: currentEmployeeId,
                employee_name: 'Current Employee',
                gmail: {
                    connected: false,
                    email: null,
                    connected_at: null,
                    expires_at: null
                }
            });
        }
    }, [currentEmployeeId]);

    const refreshGmailData = useCallback(async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            await Promise.all([
                checkGmailStatus(),
                loadGmailAccounts()
            ]);
        } finally {
            if (showLoading) setLoading(false);
        }
    }, [checkGmailStatus, loadGmailAccounts]);

    // Initialize and handle callback
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const gmailConnected = urlParams.get('gmail');
        const email = urlParams.get('email');
        const error = urlParams.get('error');
        const provider = urlParams.get('provider');
        const gmailEmail = urlParams.get('gmail_email');
        const workEmail = urlParams.get('work_email');

        if (gmailConnected === 'connected' && email && (!provider || provider === 'gmail')) {
            if (window.opener) {
                window.opener.postMessage('gmail_connected', window.location.origin);
                window.close();
            }
            toast.success(`${t('software_integration.gmail_outlook.connected')} (${email})`, { duration: 3000 });
            // Clean URL
            window.history.replaceState({}, document.title, window.location.pathname);
            refreshGmailData(true);
        } else if (error && (!provider || provider === 'gmail')) {
            const errorMessages: Record<string, string> = {
                'token_exchange_failed': t('software_integration.gmail_outlook.connection_failed'),
                'profile_fetch_failed': t('software_integration.gmail_outlook.connection_failed'),
                'callback_failed': t('software_integration.gmail_outlook.connection_failed'),
                'email_mismatch': gmailEmail && workEmail
                    ? `${t('software_integration.gmail_outlook.email_mismatch')} (${gmailEmail}) ${t('software_integration.gmail_outlook.does_not_match')} (${workEmail}). ${t('software_integration.gmail_outlook.use_work_email')}`
                    : t('software_integration.gmail_outlook.email_mismatch_simple'),
            };

            setTimeout(() => {
                toast.info(errorMessages[error] || `${t('software_integration.gmail_outlook.gmail_connection_failed')}: ${error}`, { duration: 6000 });
                window.history.replaceState({}, document.title, window.location.pathname);
                refreshGmailData(true);
            }, 2000);
        } else {
            refreshGmailData(true);
        }

        const handleMessage = (event: MessageEvent) => {
            if (event.data === 'gmail_connected') {
                refreshGmailData(true);
            }
        };

        window.addEventListener('message', handleMessage);

        return () => {
            window.removeEventListener('message', handleMessage);
        };
    }, [i18n.language, refreshGmailData, t]);

    const confirmDisconnect = async () => {
        if (!selectedAccount) return;
        toast.loading("Disconnecting account...", { id: "disconnect-account" });
        try {
            setDisconnectLoading(true);

            await disconnectSelectedAccount(selectedAccount.email);

            toast.success("Account disconnected", { id: "disconnect-account" }), { duration: 3000 };

            setConfirmOpen(false);
            setSelectedAccount(null);

            await loadGmailAccounts();
            await checkGmailStatus();
        } catch (err) {
            console.error("Disconnect failed", err);
            toast.error("Failed to disconnect account", { id: "disconnect-account" }), { duration: 3000 };
        } finally {
            setDisconnectLoading(false);
        }
    };




    // Gmail login handler - get OAuth URL and redirect
    const handleGmailLogin = async () => {
        //toast.loading("Opening Gmail login...", { id: "gmail-connect" });

        try {
            setGmailConnecting(true);

            const authData = await getGmailAuthUrl(currentEmployeeId);

            // 🔥 OPEN IN POPUP
            openPopup(authData.url, "gmail_auth");
        } catch (error: any) {
            console.error("Gmail login failed:", error);
            const errorMessage =
                error.response?.data?.message ||
                t("software_integration.gmail_outlook.connection_failed");

            toast.error(errorMessage, { duration: 3000 });
        } finally {
            setGmailConnecting(false);
        }
    };



    const confirmSignOutAll = async () => {
        try {
            setSignOutAllLoading(true);

            await disconnectGmail(currentEmployeeId); // backend signout-all

            setAccounts([]);
            await checkGmailStatus();

            toast.success("Signed out from all accounts", {
                duration: 3000,
            });

            setSignOutAllOpen(false);
        } catch (err) {
            console.error("Sign out all failed", err);
            toast.error("Failed to sign out"), { duration: 3000 };
        } finally {
            setSignOutAllLoading(false);
        }
    };

    // const formatConnectedDate = (dateString: string) => {
    //     try {
    //         return new Date(dateString).toLocaleDateString('en-US', {
    //             year: 'numeric',
    //             month: 'short',
    //             day: 'numeric',
    //             hour: '2-digit',
    //             minute: '2-digit'
    //         });
    //     } catch {
    //         return 'Invalid date';
    //     }
    // };

    // const formatExpiryDate = (dateString: string) => {
    //     try {
    //         const expiryDate = new Date(dateString);
    //         const now = new Date();
    //         const isExpired = expiryDate <= now;
    //         const timeUntilExpiry = expiryDate.getTime() - now.getTime();
    //         const hoursUntilExpiry = Math.floor(timeUntilExpiry / (1000 * 60 * 60));
    //         const minutesUntilExpiry = Math.floor((timeUntilExpiry % (1000 * 60 * 60)) / (1000 * 60));

    //         if (isExpired) {
    //             return 'Expired';
    //         } else if (hoursUntilExpiry < 1) {
    //             return `Expires in ${minutesUntilExpiry}m`;
    //         } else if (hoursUntilExpiry < 24) {
    //             return `Expires in ${hoursUntilExpiry}h ${minutesUntilExpiry}m`;
    //         } else {
    //             return expiryDate.toLocaleDateString('en-US', {
    //                 year: 'numeric',
    //                 month: 'short',
    //                 day: 'numeric'
    //             });
    //         }
    //     } catch {
    //         return 'Invalid date';
    //     }
    // };

    // const getStatusColor = (connected: boolean, tokenExpired: boolean) => {
    //     if (!connected) return 'text-gray-600';
    //     if (tokenExpired) return 'text-yellow-600';
    //     return 'text-green-600';
    // };

    // const isTokenExpired = (expiresAt?: string | null) => {
    //     if (!expiresAt) return false;
    //     try {
    //         return new Date(expiresAt) <= new Date();
    //     } catch {
    //         return false;
    //     }
    // };

    const connected = gmailStatus?.gmail?.connected || false;
    const hasAccounts = accounts.length > 0;

    return (
        <div>
            <IntegrationCard
                name={t('software_integration.gmail_outlook.name')}
                icon={<img src={GmailIcon} alt="Gmail" className="w-10 h-10" />}
                description={
                    connected
                        ? t('software_integration.gmail_outlook.connected_description', { title: t('software_integration.gmail_outlook.name') })
                        : t('software_integration.gmail_outlook.description')
                }
                isConnected={hasAccounts}
                isLoading={loading}
                isConnecting={gmailConnecting}
                onConnect={handleGmailLogin}
                integrationId="gmail"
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
                                            await loadGmailAccounts();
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
                                    onAddAccount={handleGmailLogin}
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