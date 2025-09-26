import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import GmailIcon from '@/assets/softwareIntegration/GmailIcon.svg'
import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
    getGmailAuthUrl,
    getGmailStatus,
    disconnectGmail,
    type GmailStatusResponse
} from "@/api/gmailoutlook"

export default function EmailIntegration() {
    const [gmailStatus, setGmailStatus] = useState<GmailStatusResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [gmailConnecting, setGmailConnecting] = useState(false)
    const [gmailDisconnecting, setGmailDisconnecting] = useState(false)
    
    const rawUserData = localStorage.getItem('user_data');
    const userData = rawUserData ? JSON.parse(rawUserData) : { id: 0 };
    const currentEmployeeId = userData.id;

    // Check URL params for OAuth callback result
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const gmailConnected = urlParams.get('gmail');
        const email = urlParams.get('email');
        const error = urlParams.get('error');

        if (gmailConnected === 'connected' && email) {
            toast.success(`Gmail connected successfully! (${email})`, { duration: 4000 });
            // Clean URL
            window.history.replaceState({}, document.title, window.location.pathname);
        } else if (error) {
            const errorMessages: Record<string, string> = {
                'token_exchange_failed': 'Failed to exchange authorization code. Please try again.',
                'profile_fetch_failed': 'Failed to fetch Gmail profile. Please try again.',
                'callback_failed': 'OAuth callback failed. Please try again.',
            };
            
            toast.error(errorMessages[error] || `Gmail connection failed: ${error}`, { duration: 4000 });
            // Clean URL
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }, []);

    // Initialize - check Gmail status on load
    useEffect(() => {
        checkGmailStatus();
    }, []);

    // Check Gmail integration status
    const checkGmailStatus = async () => {
        try {
            setLoading(true);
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
        } finally {
            setLoading(false);
        }
    };

    // Gmail login handler - get OAuth URL and redirect
    const handleGmailLogin = async () => {
        try {
            setGmailConnecting(true);
            
            // Get OAuth URL from backend
            const authData = await getGmailAuthUrl(currentEmployeeId);
            
            toast.info('Redirecting to Gmail authorization...', { duration: 2000 });
            
            // Redirect to Google OAuth
            window.location.href = authData.url;
            
        } catch (error: any) {
            console.error('Gmail login failed:', error);
            const errorMessage = error.response?.data?.message || 'Failed to get Gmail authorization URL. Please try again.';
            toast.error(errorMessage, { duration: 4000 });
            setGmailConnecting(false);
        }
    };

    // Disconnect Gmail
    const handleGmailDisconnect = async () => {
        try {
            setGmailDisconnecting(true);
            await disconnectGmail(currentEmployeeId);
            toast.success('Gmail disconnected successfully!', { duration: 3000 });
            await checkGmailStatus();
        } catch (error: any) {
            console.error('Failed to disconnect Gmail:', error);
            const errorMessage = error.response?.data?.message || 'Failed to disconnect Gmail. Please try again.';
            toast.error(errorMessage, { duration: 3000 });
        } finally {
            setGmailDisconnecting(false);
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

    const formatExpiryDate = (dateString: string) => {
        try {
            const expiryDate = new Date(dateString);
            const now = new Date();
            const isExpired = expiryDate <= now;
            const timeUntilExpiry = expiryDate.getTime() - now.getTime();
            const hoursUntilExpiry = Math.floor(timeUntilExpiry / (1000 * 60 * 60));
            const minutesUntilExpiry = Math.floor((timeUntilExpiry % (1000 * 60 * 60)) / (1000 * 60));

            if (isExpired) {
                return 'Expired';
            } else if (hoursUntilExpiry < 1) {
                return `Expires in ${minutesUntilExpiry}m`;
            } else if (hoursUntilExpiry < 24) {
                return `Expires in ${hoursUntilExpiry}h ${minutesUntilExpiry}m`;
            } else {
                return expiryDate.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                });
            }
        } catch {
            return 'Invalid date';
        }
    };

    const getStatusColor = (connected: boolean) => {
        return connected ? 'text-green-600' : 'text-gray-600';
    };

    const isTokenExpired = (expiresAt?: string | null) => {
        if (!expiresAt) return false;
        try {
            return new Date(expiresAt) <= new Date();
        } catch {
            return false;
        }
    };

    const EmailCard = ({
        title,
        icon,
        connected,
        email,
        connectedAt,
        expiresAt,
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
        const tokenExpired = isTokenExpired(expiresAt);
        //const showWarning = connected && (tokenExpired || webhookStatus !== 'active');

        return (
           <Card className="w-full max-w-sm text-center min-h-[550px] shadow-lg rounded-2xl">
            <CardContent className="flex flex-col items-center p-6 space-y-6">
                    {/* Icon with status indicator */}
                    <div className="relative">
                        <div className="text-white p-4 rounded-full shadow-md">
                            {icon}
                        </div>
                        {!loading && (
                            <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                                connected && !tokenExpired ? 'bg-green-500' : 
                                connected && tokenExpired ? 'bg-yellow-500' : 
                                'bg-gray-400'
                            }`}>
                            </div>
                        )}
                    </div>

                    {/* Title and Status */}
                    <div>
                        <h2 className="text-xl font-semibold font-funnel">{title}</h2>
                        <p className={`text-sm mt-1 font-funnel ${getStatusColor(connected && !tokenExpired)}`}>
                            {loading ? 'Checking status...' :
                                connected ? (tokenExpired ? 'Token Expired' : 'Connected') : 'Not Connected'}
                        </p>
                        {employeeName && (
                            <p className="text-xs text-gray-500 font-funnel mt-1">
                                Employee: {employeeName}
                            </p>
                        )}
                    </div>

                    {/* Connection Details */}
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

                    {/* Warning Messages */}
                    {/* showWarning && (
                        <div className="w-full text-center bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                            {tokenExpired && (
                                <p className="text-sm text-yellow-700 font-funnel">
                                    ⚠️ Token expired. Please reconnect.
                                </p>
                            )}
                            {webhookStatus !== 'active' && !tokenExpired && (
                                <p className="text-sm text-yellow-700 font-funnel">
                                    ⚠️ Webhook not active. Real-time sync may not work.
                                </p>
                            )}
                        </div>
                    ) */}

                    {/* Description */}
                    <p className="text-gray-600 text-sm leading-relaxed font-funnel text-center">
                        {connected && !tokenExpired
                            ? `Your ${title} account is connected and ready to sync emails.`
                            : description
                        }
                    </p>

                    {/* Action Button */}
                    <Button
                        className={`w-full font-medium font-funnel py-2 rounded-xl ${
                            connected && !tokenExpired
                                ? 'bg-red-600 hover:bg-red-700 text-white'
                                : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                        onClick={connected && !tokenExpired ? onDisconnect : onConnect}
                        disabled={loading || connecting || disconnecting}
                    >
                        {loading ? 'Checking...' :
                            connecting ? 'Connecting...' :
                                disconnecting ? 'Disconnecting...' :
                                    connected && !tokenExpired ? 'Disconnect' : 'Connect'}
                    </Button>

                    {/* Token Expiry Info */}
                    {connected && expiresAt && !tokenExpired && (
                        <div className="w-full text-center">
                            <p className="text-xs text-gray-500 font-funnel">
                                {formatExpiryDate(expiresAt)}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="flex flex-wrap gap-6 items-start justify-start bg-gray-50 p-4">
            <EmailCard
                title="Gmail"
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
                description="Connect your Gmail with Arches CRM to bring all conversations in one place. Stay on top of client communication without switching tabs."
            />
        </div>
    );
}