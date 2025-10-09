import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReactNode } from "react";
import { usePermissionStore } from "@/stores/permissionStore";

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
    expiryDate?: string
};

export default function IntegrationCard({
    name,
    icon,
    description,
    isConnected,
    isLoading = false,
    isConnecting = false,
    isDisconnecting = false,
    credentials,
    onConnect,
    onDisconnect,
    expiryDate
}: IntegrationCardProps) {
    const getButtonText = (moduleName: string) => {
        if (isLoading) return "Checking...";
        if (isConnecting) return "Connecting...";
        if (isDisconnecting) return "Disconnecting...";
        if (isConnected && moduleName === "Twilio") return "View Details";
        return isConnected ? "Disconnect" : "Connect";
    };

    const getStatusColor = () => {
        if (isLoading) return "text-gray-500";
        return isConnected ? "text-green-600" : "text-gray-600";
    };
 const permission = usePermissionStore((state) => state.permissions);
    return (
        <div className="flex items-left justify-left bg-gray-50 p-4">
            <Card className="w-full max-w-full sm:max-w-md lg:max-w-lg text-center min-h-auto shadow-lg rounded-2xl">
                <CardContent className="flex flex-col items-center p-6 space-y-6">
                    {/* Icon with status indicator */}
                    <div className="relative">
                        <div className={`${name === "WhatsApp" ? "bg-green-500 text-white" : "bg-white text-blue-500"} bg-blue-500 text-white p-4 rounded-full shadow-md`}>
                            {icon}
                        </div>
                        {!isLoading && (
                            <div
                                className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${isConnected ? "bg-green-500" : "bg-gray-400"
                                    }`}
                            />
                        )}
                    </div>

                    {/* Title + Status */}
                    <div>
                        <h2 className="text-xl font-semibold font-funnel">{name}</h2>
                        <p
                            className={`text-sm mt-1 font-funnel ${getStatusColor()}`}
                        >
                            {isLoading
                                ? "Checking status..."
                                : isConnected
                                    ? "Connected"
                                    : "Not Connected"}
                        </p>
                    </div>

                    {/* Credentials Info */}
                    {isConnected && credentials && (
                        <div className="w-full space-y-2 text-left bg-gray-50 p-3 rounded-lg">
                            {Object.entries(credentials).map(([key, value]) => (
                                <div
                                    key={key}
                                    className="flex justify-between items-center"
                                >
                                    <span className="text-sm text-gray-600 font-funnel capitalize">
                                        {key}:
                                    </span>
                                    <span className="text-sm font-medium font-funnel">
                                        {value}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Description */}
                    <p className="text-gray-600 text-sm leading-relaxed font-funnel">
                        {description}
                    </p>

                    {/* Action Button */}
                    {permission.includes('settings.software_integration.add') && 
                    <Button
                        className={`w-full font-medium font-funnel py-2 rounded-xl ${name === "Twilio"
                                ? "bg-blue-600 hover:bg-blue-700 text-white"
                                : isConnected
                                    ? "bg-red-600 hover:bg-red-700 text-white"
                                    : "bg-blue-600 hover:bg-blue-700 text-white"
                            }`}
                        onClick={isConnected ? onDisconnect : onConnect}
                        disabled={isLoading || isConnecting || isDisconnecting}
                    >
                        {getButtonText(name)}
                    </Button>
                    }

                    {isConnected && expiryDate && (
                        <div className="w-full text-center">
                            <p className="text-xs text-gray-500 font-funnel">
                                Token expires: {expiryDate}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
