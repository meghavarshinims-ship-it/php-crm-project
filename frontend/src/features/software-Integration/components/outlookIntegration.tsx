import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import OutlookIcon from '@/assets/softwareIntegration/OutlookIcon.svg';
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
    getOutlookAuthUrl,
    getOutlookStatus,
    disconnectOutlook,
    type OutlookStatusResponse
} from "@/api/gmailoutlook";

export default function OutlookIntegration() {
    const [outlookStatus, setOutlookStatus] = useState<OutlookStatusResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);
    const [disconnecting, setDisconnecting] = useState(false);
    
    const rawUserData = localStorage.getItem('user_data');
    const userData = rawUserData ? JSON.parse(rawUserData) : { id: 0 };
    const currentEmployeeId = userData.id;

    // Check URL params for OAuth callback result
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const connected = urlParams.get('outlook');
        const email = urlParams.get('email');
        const error = urlParams.get('error');
        const outlookEmail = urlParams.get('outlook_email');
        const workEmail = urlParams.get('work_email');

        if (connected === 'connected' && email) {
            toast.success(`Outlook connected successfully! (${email})`, { duration: 4000 });
            window.history.replaceState({}, document.title, window.location.pathname);
        } else if (error) {
            const errorMessages: Record<string, string> = {
                'token_exchange_failed': 'Failed to exchange authorization code. Please try again.',
                'profile_fetch_failed': 'Failed to fetch Outlook profile. Please try again.',
                'callback_failed': 'OAuth callback failed. Please try again.',
                'email_mismatch': outlookEmail && workEmail 
                    ? `Outlook account (${outlookEmail}) does not match your work email (${workEmail}). Please login with your work email.`
                    : 'Outlook email does not match your work email. Please use your work email.',
            };
            
           setTimeout(() => {
                toast.info(errorMessages[error] || `Outlook connection failed: ${error}`, { duration: 6000 });
                window.history.replaceState({}, document.title, window.location.pathname);
            }, 2000);
        }
    }, []);

    // Initialize - check Outlook status on load
    useEffect(() => {
        checkOutlookStatus();
    }, []);

    // Check Outlook integration status
    const checkOutlookStatus = async () => {
        try {
            setLoading(true);
            const statusData = await getOutlookStatus(currentEmployeeId);
            setOutlookStatus(statusData);
        } catch (error: any) {
            console.error('Error checking Outlook status:', error);
            setOutlookStatus({
                employee_id: currentEmployeeId,
                employee_name: 'Current Employee',
                outlook: {
                    connected: false,
                    email: null,
                    connected_at: null,
                    expires_at: null
                }
            });
        } finally {
            setLoading(false);
        }
    };

    // Outlook login handler - get OAuth URL and redirect
    const handleOutlookLogin = async () => {
        try {
            setConnecting(true);
            const authData = await getOutlookAuthUrl(currentEmployeeId);
            toast.info('Redirecting to Outlook authorization...', { duration: 2000 });
            window.location.href = authData.url;
        } catch (error: any) {
            console.error('Outlook login failed:', error);
            const errorMessage = error.response?.data?.message || 'Failed to get Outlook URL. Please try again.';
            toast.error(errorMessage, { duration: 4000 });
            setConnecting(false);
        }
    };

    // Disconnect Outlook
    const handleOutlookDisconnect = async () => {
        try {
            setDisconnecting(true);
            await disconnectOutlook(currentEmployeeId);
            toast.success('Outlook disconnected successfully!', { duration: 3000 });
            await checkOutlookStatus();
        } catch (error: any) {
            console.error('Failed to disconnect Outlook:', error);
            const errorMessage = error.response?.data?.message || 'Failed to disconnect Outlook. Please try again.';
            toast.error(errorMessage, { duration: 3000 });
        } finally {
            setDisconnecting(false);
        }
    };

    const formatConnectedDate = (dateString: string) => {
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

    const EmailCard = ({
        title,
        icon,
        connected,
        email,
        connectedAt,
        //expiresAt,
        webhookStatus,
        employeeName,
        onConnect,
        onDisconnect,
        connecting,
        disconnecting,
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
        return (
            <Card className="w-full max-w-sm text-center min-h-auto h-full shadow-lg rounded-2xl">
                <CardContent className="flex flex-col items-center p-6 space-y-6">
                    <div className="relative">
                        <div className="text-white p-4 rounded-full shadow-md">
                            {icon}
                        </div>
                        {!loading && (
                            <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                                connected ? 'bg-green-500' : 'bg-gray-400'
                            }`}>
                            </div>
                        )}
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold font-funnel">{title}</h2>
                        <p className={`text-sm mt-1 font-funnel ${connected ? 'text-green-600' : 'text-gray-600'}`}>
                            {loading ? 'Checking status...' :
                                connected ? 'Connected' : 'Not Connected'}
                        </p>
                        {employeeName && (
                            <p className="text-xs text-gray-500 font-funnel mt-1">
                                Employee: {employeeName}
                            </p>
                        )}
                    </div>

                    {connected && email && (
                        <div className="w-full space-y-2 text-left bg-gray-50 p-3 rounded-lg">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600 font-funnel">Email:</span>
                                <span className="text-sm font-medium font-funnel truncate ml-2">{email}</span>
                            </div>
                            {connectedAt && (
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-gray-600 font-funnel">Connected:</span>
                                    <span className="text-sm font-medium font-funnel">{formatConnectedDate(connectedAt)}</span>
                                </div>
                            )}
                            {webhookStatus && (
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-gray-600 font-funnel">Webhook:</span>
                                    <span className={`text-sm font-medium font-funnel ${
                                        webhookStatus === 'active' ? 'text-green-600' : 'text-red-600'
                                    }`}>
                                        {webhookStatus}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    <p className="text-gray-600 text-sm leading-relaxed font-funnel text-center">
                        {connected
                            ? `Your ${title} account is connected and ready to sync emails.`
                            : description
                        }
                    </p>

                    <Button
                        className={`w-full font-medium font-funnel py-2 rounded-xl ${
                            connected
                                ? 'bg-red-600 hover:bg-red-700 text-white'
                                : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                        onClick={connected ? onDisconnect : onConnect}
                        disabled={loading || connecting || disconnecting}
                    >
                        {loading ? 'Checking...' :
                            connecting ? 'Connecting...' :
                                disconnecting ? 'Disconnecting...' :
                                    connected ? 'Disconnect' : 'Connect'}
                    </Button>
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="flex flex-wrap gap-6 items-start justify-start bg-gray-50 p-4">
            <EmailCard
                title="Outlook"
                icon={<img src={OutlookIcon} alt="Outlook" className="w-12 h-12" />}
                connected={outlookStatus?.outlook?.connected || false}
                email={outlookStatus?.outlook?.email ?? null}
                connectedAt={outlookStatus?.outlook?.connected_at ?? null}
                expiresAt={outlookStatus?.outlook?.expires_at}
                webhookStatus={outlookStatus?.outlook?.webhook_status}
                employeeName={outlookStatus?.employee_name}
                onConnect={handleOutlookLogin}
                onDisconnect={handleOutlookDisconnect}
                connecting={connecting}
                disconnecting={disconnecting}
                description="Connect your Outlook with Arches CRM to sync and manage all emails seamlessly."
            />
        </div>
    );
}
