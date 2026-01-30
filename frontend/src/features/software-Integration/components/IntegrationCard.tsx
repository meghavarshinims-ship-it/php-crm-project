import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReactNode } from "react";
import { usePermissionStore } from "@/stores/permissionStore";
import { Link2 } from "lucide-react"
import { useTranslation } from "react-i18next";

type IntegrationCardProps = {
    name: string;
    icon: ReactNode;
    description: string | ReactNode;
    isConnected: boolean;
    isLoading?: boolean;
    isConnecting?: boolean;
    isDisconnecting?: boolean;
    credentials?: Record<string, string | ReactNode>;
    onConnect: () => void;
    onDisconnect: () => void;
    expiryDate?: string;
    integrationId?: string;
};


export default function IntegrationCard({
    name,
    icon,
    description,
    isConnected,
    isLoading = false,
    isConnecting = false,
    isDisconnecting = false,
    //credentials,
    onConnect,
    onDisconnect,
    // expiryDate
    integrationId
}: IntegrationCardProps) {
    const { t } = useTranslation();
    const getButtonText = (moduleName: string) => {
        if (isLoading) return t('software_integration.checking');
        if (isConnecting) return t('software_integration.connecting');
        if (isDisconnecting) return t('software_integration.disconnecting');
        if (isConnected && (moduleName === "Twilio" || moduleName === "SMTP & IMAP" || moduleName === "Shopify")) return t('software_integration.view_details');
        return isConnected ? t('software_integration.disconnect') : t('software_integration.connect');
    };

    // const getStatusColor = () => {
    //     if (isLoading) return "text-gray-500";
    //     return isConnected ? "text-green-600" : "text-gray-600";
    // };
    const permission = usePermissionStore((state) => state.permissions);
    return (
        <div className="flex items-left justify-left">
            <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-left min-h-auto shadow-lg rounded-2xl py-3 gap-4 h-full">
                <CardContent className="flex flex-col items-left px-4 pt-3 pb-2 space-y-2">
                    {/* Icon with status indicator */}
                    <div className="relative mb-4">
                        <div className={`${integrationId === "whatsapp" ? "bg-green-500 text-white" : "bg-white text-blue-500 border border-blue-100"} p-3 rounded-lg shadow-md w-16 h-16 flex items-center justify-center`}>
                            {icon}
                        </div>
                        {/* {!isLoading && (
                            <div
                                className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${isConnected ? "bg-green-500" : "bg-gray-400"
                                    }`}
                            />
                        )} */}
                    </div>

                    {/* Title + Status */}
                    <div>
                        <h2 className="text-xl font-semibold ">{name}</h2>
                        {/* <p
                            className={`text-sm mt-1  ${getStatusColor()}`}
                        >
                            {isLoading
                                ? "Checking status..."
                                : isConnected
                                    ? "Connected"
                                    : "Not Connected"}
                        </p> */}
                    </div>

                    {/* Credentials Info */}
                    {/* {isConnected && credentials && (
                        <div className="w-full space-y-2 text-left bg-gray-50 p-3 rounded-lg">
                            {Object.entries(credentials).map(([key, value]) => (
                                <div
                                    key={key}
                                    className="flex justify-between items-center"
                                >
                                    <span className="text-sm text-gray-600  capitalize">
                                        {key}:
                                    </span>
                                    <span className="text-sm font-medium ">
                                        {value}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )} */}

                    {/* Description */}
                    <p className="text-gray-600 text-sm leading-relaxed mb-3">
                        {description}
                    </p>

                    <hr />

                    {/* Action Button */}
                    {permission.includes('settings.software_integration.add') &&
                        <Button
                            className={`w-fit font-medium py-2 rounded-md ${(name === "Twilio" || name === "SMTP & IMAP" || name === "Shopify")
                                ? "bg-background hover:bg-blue-700 text-black hover:text-white"
                                : isConnected
                                    ? "bg-red-600 hover:bg-red-700 text-white"
                                    : "bg-background hover:bg-blue-700 text-black hover:text-white"
                                }`}
                            onClick={isConnected ? onDisconnect : onConnect}
                            disabled={isLoading || isConnecting || isDisconnecting}
                        >
                            {isConnected ? (
                                <Link2 className="w-5 h-5 mr-2" />
                            ) : (
                                <Link2 className="w-5 h-5 mr-2" />
                            )}
                            {getButtonText(name)}
                        </Button>
                    }

                    {/* {isConnected && expiryDate && (
                        <div className="w-full text-center">
                            <p className="text-xs text-gray-500 ">
                                Token expires: {expiryDate}
                            </p>
                        </div>
                    )} */}
                </CardContent>
            </Card>
        </div>
    );
}
