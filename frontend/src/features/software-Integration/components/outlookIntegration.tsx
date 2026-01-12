import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import OutlookIcon from '@/assets/softwareIntegration/OutlookIcon.svg';
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
    getOutlookAuthUrl,
    getOutlookStatus,
    disconnectOutlook
} from "@/api/gmailoutlook";
import { usePermissionStore } from "@/stores/permissionStore";
import { ChevronDown, Link2 } from "lucide-react"
import { useTranslation } from "react-i18next";
import { activateEmail, disconnectSelectedAccount, getConnectedAccountsByProvider } from "@/api/emailApi";
import AccountList, { Account } from "@/features/email/AccountList";
import DisconnectConfirmDialog from "@/features/email/DisconnectConfirmDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AccountListSkeleton } from "@/features/email/AccountListSkeleton";
import SignOutAllConfirmDialog from "@/features/email/SignOutAllConfirmDialog";


export default function OutlookIntegration() {
    const { t, i18n } = useTranslation();
    const [outlookStatus, setOutlookStatus] = useState<{ id: number | null } | null>(null);

    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);
    const [disconnecting, setDisconnecting] = useState(false);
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
            toast.error("Failed to disconnect account");
        } finally {
            setDisconnectLoading(false);
        }
    };

    const confirmSignOutAll = async () => {
        try {
            setSignOutAllLoading(true);

            await disconnectOutlook(); // backend signout-all for outlook

            setAccounts([]);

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
            toast.success(`${t('software_integration.gmail_outlook.connected')} (${email})`, { duration: 4000 });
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

            toast.success("Outlook login opened in new tab", {
                id: "outlook-connect",
                duration: 2000,
            });
        } catch (error: any) {
            toast.error("Outlook login failed");
        } finally {
            setConnecting(false);
        }
    };

    // Disconnect Outlook
    const handleOutlookDisconnect = async () => {
        try {
            setDisconnecting(true);
            await disconnectOutlook();
            toast.success(t('software_integration.gmail_outlook.disconnected'), { duration: 3000 });
            await checkOutlookStatus();
            await loadOutlookAccounts();
        } catch (error: any) {
            console.error('Failed to disconnect Outlook:', error);
            const errorMessage = error.response?.data?.message || t('software_integration.gmail_outlook.disconnect_failed');
            toast.error(errorMessage, { duration: 3000 });
        } finally {
            setDisconnecting(false);
        }
    };

    /* const formatConnectedDate = (dateString: string) => {
         try {
             return new Date(dateString).toLocaleDateString('en-US', {
                 year: 'numeric',
                 month: 'short',
                 day: 'numeric',
                 hour: '2-digit',
                 minute: '2-digit'
             });
         } catch {
             return 'Invalid date';
         }
     };
     */

    const EmailCard = ({
        title,
        icon,
        outlookStatus,
        onConnect,
        connecting,
        description,
    }: {
        title: string;
        icon: React.ReactNode;
        outlookStatus: { id: number | null } | null,
        // connected: boolean;

        onConnect: () => void;
        onDisconnect: () => void;
        connecting: boolean;
        disconnecting: boolean;
        description: string;
    }) => {
        const permission = usePermissionStore((state) => state.permissions);

        return (
            <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-left min-h-auto shadow-lg rounded-2xl py-3 gap-4">
                <CardContent className="flex flex-col items-left px-4 pt-3 pb-2 space-y-2">
                    <div className="relative mb-4">
                        <div className="text-white p-3 rounded-lg shadow-md w-16 h-16 flex items-center">
                            {icon}
                        </div>
                        {/* {!loading && (
                            <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                                outlookStatus?.id ? 'bg-green-500' : 'bg-gray-400'
                            }`}>
                            </div>
                        )} */}
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold ">{title}</h2>
                        {/* <p className={`text-sm mt-1  ${outlookStatus?.id ? 'text-green-600' : 'text-gray-600'}`}>
                            {loading ? 'Checking status...' :
                                outlookStatus?.id ? 'Connected' : 'Not Connected'}
                        </p> */}
                        {/*employeeName && (
                            <p className="text-xs text-gray-500  mt-1">
                                Employee: {employeeName}
                            </p>
                        )*/}
                    </div>

                    {/*outlookStatus?.id  && (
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
                    )*/}

                    <p className="text-gray-600 text-sm leading-relaxed text-left">
                        {outlookStatus?.id
                            ? t('software_integration.gmail_outlook.connected_description', { title })
                            : description
                        }
                    </p>

                    <hr />

                    {/* {permission.includes('settings.software_integration.add') &&
                        <Button
                            className={`w-fit font-medium py-2 rounded-md ${outlookStatus?.id
                                ? 'bg-red-600 hover:bg-red-700 text-white'
                                : 'bg-background hover:bg-blue-700 text-black hover:text-white'
                                }`}
                            onClick={outlookStatus?.id ? onDisconnect : onConnect}
                            disabled={loading || connecting || disconnecting}
                        >
                            {outlookStatus?.id ? (
                                <Link2 className="w-5 h-5 mr-2" />
                            ) : (
                                <Link2 className="w-5 h-5 mr-2" />
                            )}
                            {loading ? t('software_integration.checking') :
                                connecting ? t('software_integration.connecting') :
                                    disconnecting ? t('software_integration.disconnecting') :
                                        outlookStatus?.id ? t('software_integration.disconnect') : t('software_integration.connect')}
                        </Button>
                    } */}

                    {permission.includes('settings.software_integration.add') && (
                        <div className="flex items-center justify-between gap-3">
                            {/* CONNECT / DISCONNECT BUTTON */}
                            {!hasAccounts && (
                                <Button
                                    onClick={onConnect}
                                    disabled={loading || connecting}
                                    className="font-medium py-2 rounded-md
      bg-background hover:bg-blue-700 text-black hover:text-white"
                                >
                                    <Link2 className="w-5 h-5 mr-2" />
                                    {loading
                                        ? t("software_integration.checking")
                                        : connecting
                                            ? t("software_integration.connecting")
                                            : t("software_integration.connect")}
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
                                                        toast.success(`Switched to ${acc.email}`, {
                                                            id: "switch",
                                                            duration: 2000,
                                                        });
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
                                                onAddAccount={handleOutlookLogin}
                                                onSignOutAll={() => setSignOutAllOpen(true)}
                                            />
                                        )}
                                    </PopoverContent>
                                </Popover>
                            )}
                        </div>
                    )}

                    {/* <AccountList
                        accounts={accounts}
                        title="Outlook Accounts"
                        onActivate={async (acc) => {
                            toast.loading("Redirecting to Gmail...", { id: "gmail-connect" });
                            try {
                                await activateEmail(acc.email);
                                await loadOutlookAccounts();
                                toast.success(`Switched to ${acc.email}`, { id: "gmail-connect", duration: 2000 });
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

                </CardContent>
            </Card>
        );
    };

    return (
        <div className="flex items-left justify-left">
            <EmailCard
                title={t('software_integration.gmail_outlook.outlook_title')}
                icon={<img src={OutlookIcon} alt="Outlook" className="" />}
                outlookStatus={outlookStatus}

                onConnect={handleOutlookLogin}
                onDisconnect={handleOutlookDisconnect}
                connecting={connecting}
                disconnecting={disconnecting}
                description={t('software_integration.gmail_outlook.description')}
            />
        </div>
    );
}
