import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import OutlookIcon from '@/assets/softwareIntegration/OutlookIcon.svg';
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
    getOutlookAuthUrl,
    getOutlookStatus,
    disconnectOutlook
} from "@/api/gmailoutlook";
import { usePermissionStore } from "@/stores/permissionStore";
import { Link2 } from "lucide-react"

export default function OutlookIntegration() {
  const [outlookStatus, setOutlookStatus] = useState<{ id: number | null } | null>(null);

    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);
    const [disconnecting, setDisconnecting] = useState(false);
    
   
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
            const statusData = await getOutlookStatus();
            setOutlookStatus({ id: statusData?.id ?? null });

        } catch (error: any) {
            console.error('Error checking Outlook status:', error);
            setOutlookStatus({id:null});
        } finally {
            setLoading(false);
        }
    };

    // Outlook login handler - get OAuth URL and redirect
    const handleOutlookLogin = async () => {
        try {
            setConnecting(true);
            const authData = await getOutlookAuthUrl();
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
            await disconnectOutlook();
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
        onDisconnect,
        connecting,
        disconnecting,
        description,
    }: {
        title: string;
        icon: React.ReactNode;
        outlookStatus:{ id: number | null } | null,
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
                            ? `Your ${title} account is connected and ready to sync emails.`
                            : description
                        }
                    </p>

                    <hr />

                    {permission.includes('settings.software_integration.add') && 
                    <Button
                        className={`w-fit font-medium py-2 rounded-md ${
                            outlookStatus?.id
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
                        {loading ? 'Checking...' :
                            connecting ? 'Connecting...' :
                                disconnecting ? 'Disconnecting...' :
                                    outlookStatus?.id ? 'Disconnect' : 'Connect'}
                    </Button>
                    }
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="flex items-left justify-left">
            <EmailCard
                title="Outlook"
                icon={<img src={OutlookIcon} alt="Outlook" className="" />}
                outlookStatus={outlookStatus}
           
                onConnect={handleOutlookLogin}
                onDisconnect={handleOutlookDisconnect}
                connecting={connecting}
                disconnecting={disconnecting}
                description="Connect your Outlook with Arches CRM to sync and manage all emails seamlessly."
            />
        </div>
    );
}
