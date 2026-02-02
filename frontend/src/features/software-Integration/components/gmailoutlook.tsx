import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import GmailIcon from '@/assets/softwareIntegration/GmailIcon.svg'
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import {
    getGmailAuthUrl,
    getGmailStatus,
    disconnectGmail,
    type GmailStatusResponse
} from "@/api/gmailoutlook"
import { usePermissionStore } from "@/stores/permissionStore"
import { ChevronDown, Link2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { activateEmail, disconnectSelectedAccount, getConnectedAccountsByProvider } from "@/api/emailApi"
import DisconnectConfirmDialog from "@/features/email/DisconnectConfirmDialog"
import AccountList, { Account } from "@/features/email/AccountList"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { AccountListSkeleton } from "@/features/email/AccountListSkeleton"
import SignOutAllConfirmDialog from "@/features/email/SignOutAllConfirmDialog"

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
    const [gmailDisconnecting, setGmailDisconnecting] = useState(false)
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
            toast.success(`${t('software_integration.gmail_outlook.connected')} (${email})`, { duration: 4000 });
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

            toast.success("Account disconnected", { id: "disconnect-account" });

            setConfirmOpen(false);
            setSelectedAccount(null);

            await loadGmailAccounts();
            await checkGmailStatus();
        } catch (err) {
            console.error("Disconnect failed", err);
            toast.error("Failed to disconnect account", { id: "disconnect-account" });
        } finally {
            setDisconnectLoading(false);
        }
    };




    // Gmail login handler - get OAuth URL and redirect
    const handleGmailLogin = async () => {
        toast.loading("Opening Gmail login...", { id: "gmail-connect" });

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

            toast.error(errorMessage, { duration: 4000 });
        } finally {
            setGmailConnecting(false);
        }
    };

    // Disconnect Gmail
    const handleGmailDisconnect = async () => {
        try {
            setGmailDisconnecting(true);
            await disconnectGmail(currentEmployeeId);
            await checkGmailStatus();
            await loadGmailAccounts(); // ✅ refresh list
            toast.success(t('software_integration.gmail_outlook.disconnected'), { duration: 3000 });
            await checkGmailStatus();
        } catch (error: any) {
            console.error('Failed to disconnect Gmail:', error);
            const errorMessage = error.response?.data?.message || t('software_integration.gmail_outlook.disconnect_failed');
            toast.error(errorMessage, { duration: 3000 });
        } finally {
            setGmailDisconnecting(false);
        }
    };

    const confirmSignOutAll = async () => {
        try {
            setSignOutAllLoading(true);

            await disconnectGmail(currentEmployeeId); // backend signout-all

            setAccounts([]);
            await checkGmailStatus();

            toast.success("Signed out from all accounts", {
                duration: 2000,
            });

            setSignOutAllOpen(false);
        } catch (err) {
            console.error("Sign out all failed", err);
            toast.error("Failed to sign out");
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

    const EmailCard = ({
        title,
        icon,
        connected,
        //email,
        //connectedAt,
        // expiresAt,
        //webhookStatus,
        //employeeName,
        onConnect,
        connecting,
        description,
    }: {
        title: string;
        icon: React.ReactNode;
        connected: boolean;
        email: string | null;
        connectedAt: string | null;
        expiresAt?: string | null;
        webhookStatus?: string;
        employeeName?: string;
        onConnect: () => void;
        onDisconnect: () => void;
        connecting: boolean;
        disconnecting: boolean;
        description: string;
    }) => {
        //const tokenExpired = isTokenExpired(expiresAt);
        //const showWarning = connected && (tokenExpired || webhookStatus !== 'active');
        const permission = usePermissionStore((state) => state.permissions);
        const hasAccounts = accounts.length > 0;

        return (
            <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-left min-h-auto shadow-lg rounded-2xl py-3 gap-4 h-full">
                <CardContent className="flex flex-col items-left px-4 pt-3 pb-2 space-y-2">
                    {/* Icon with status indicator */}
                    <div className="relative mb-4">
                        <div className="text-white p-3 rounded-lg shadow-md w-16 h-16 flex items-center">
                            {icon}
                        </div>
                        {/* {!loading && (
                        <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                            connected ? 'bg-green-500' : 'bg-gray-400'
                        }`}>
                        </div>
                    )} */}
                    </div>

                    {/* Title and Status */}
                    <div>
                        <h2 className="text-xl font-semibold ">{title}</h2>
                        {/* <p className={`text-sm mt-1  ${connected ? 'text-green-600' : 'text-gray-600'}`}>
                        {loading ? 'Checking status...' :
                            connected ? 'Connected' : 'Not Connected'}
                    </p>
                    {employeeName && (
                        <p className="text-xs text-gray-500  mt-1">
                            Employee: {employeeName}
                        </p>
                    )} */}
                    </div>

                    {/* Connection Details */}
                    {/* {connected && email && (
                    <div className="w-full space-y-2 text-left bg-gray-50 p-3 rounded-lg">
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-600 ">Email:</span>
                            <span className="text-sm font-medium  truncate ml-2">{email}</span>
                        </div>
                        {connectedAt && (
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600 ">Connected:</span>
                                <span className="text-sm font-medium ">{formatConnectedDate(connectedAt)}</span>
                            </div>
                        )}
                        {webhookStatus && (
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600 ">Webhook:</span>
                                <span className={`text-sm font-medium  ${
                                    webhookStatus === 'active' ? 'text-green-600' : 'text-red-600'
                                }`}>
                                    {webhookStatus}
                                </span>
                            </div>
                        )}
                    </div>
                )} */}

                    {/* Description */}
                    <p className="text-gray-600 text-sm leading-relaxed text-left">
                        {connected
                            ? t('software_integration.gmail_outlook.connected_description', { title })
                            : description
                        }
                    </p>

                    <hr />

                    {permission.includes('settings.software_integration.add') && (
                        <div className="flex gap-3 flex-wrap">
                            {/* CONNECT / DISCONNECT BUTTON */}
                            {/* CONNECT BUTTON – ONLY WHEN NO ACCOUNTS */}
                            {!hasAccounts && (
                                <Button
                                    onClick={onConnect}
                                    disabled={loading || connecting}
                                    className="w-fit font-medium py-2 rounded-md
      bg-background hover:bg-blue-700 text-black hover:text-white"
                                >
                                    <Link2 className="w-5 h-5 mr-2" />
                                    {loading
                                        ? t('software_integration.checking')
                                        : connecting
                                            ? t('software_integration.connecting')
                                            : t('software_integration.connect')}
                                </Button>
                            )}

                            {/* MANAGE ACCOUNTS BUTTON */}
                            {hasAccounts && (
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            disabled={switching}
                                            className="flex items-center gap-2"
                                        >
                                            {switching
                                                ? t("software_integration.gmail_outlook.switching")
                                                : `${t("software_integration.gmail_outlook.manage_account")}`}
                                            <ChevronDown className="w-4 h-4" />
                                        </Button>
                                    </PopoverTrigger>

                                    <PopoverContent align="start" className="p-0 w-[300px] sm:w-[400px] rounded-xl">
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

                                                        toast.success(
                                                            `Switched to ${acc.email}`,
                                                            { id: "switch", duration: 2000 }
                                                        );
                                                    } catch {
                                                        toast.error("Failed to switch account", { id: "switch" });
                                                    } finally {
                                                        setSwitching(false);
                                                    }
                                                }}
                                                onDisconnect={(acc) => {
                                                    setSelectedAccount(acc);
                                                    setConfirmOpen(true);
                                                }}
                                                onAddAccount={() => {
                                                    handleGmailLogin(); // opens in new tab
                                                }}
                                                onSignOutAll={() => {
                                                    setSignOutAllOpen(true);
                                                }}
                                            />
                                        )}
                                    </PopoverContent>
                                </Popover>
                            )}
                        </div>
                    )}

                    {/* <AccountList
                        accounts={accounts}
                        title="Gmail Accounts"
                        onActivate={async (acc) => {
                            toast.loading("Switching account...", { id: "activate-account" });
                            try {
                                await activateEmail(acc.email);
                                toast.success("Account activated", { id: "activate-account" });
                                await loadGmailAccounts();
                            } catch {
                                toast.error("Failed to activate account");
                            }
                        }}
                        onDisconnect={(acc) => {
                            setSelectedAccount(acc);
                            setConfirmOpen(true);
                        }}
                    /> */}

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

                    {/* Token Expiry Info - Show for all connected accounts */}
                    {/* {connected && expiresAt && (
                    <div className="w-full text-center">
                        <p className="text-xs text-gray-500 ">
                            {formatExpiryDate(expiresAt)}
                        </p>
                    </div>
                )} */}
                </CardContent>
            </Card>
        );
    };


    return (
        <div className="flex items-start justify-start">
            <EmailCard
                title={t('software_integration.gmail_outlook.name')}
                icon={<img src={GmailIcon} alt="Gmail" className="w-12 h-12" />}
                connected={gmailStatus?.gmail?.connected || false}
                email={gmailStatus?.gmail?.email ?? null}
                connectedAt={gmailStatus?.gmail?.connected_at ?? null}
                expiresAt={gmailStatus?.gmail?.expires_at}
                webhookStatus={gmailStatus?.gmail?.webhook_status}
                employeeName={gmailStatus?.employee_name}
                onConnect={handleGmailLogin}
                onDisconnect={handleGmailDisconnect}
                connecting={gmailConnecting}
                disconnecting={gmailDisconnecting}
                description={t('software_integration.gmail_outlook.description')}
            />
        </div>
    );
}