import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReactNode } from "react";
import { useSearch } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { usePermissionStore } from "@/stores/permissionStore";
import { Link2, User, Settings } from "lucide-react"
import { useTranslation } from "react-i18next";

type IntegrationCardProps = {
    name: string;
    icon: ReactNode;
    description: string | ReactNode;
    isConnected: boolean;
    isLoading?: boolean;
    isConnecting?: boolean;
    isDisconnecting?: boolean;
    onConnect?: () => void;
    onDisconnect?: () => void;
    integrationId?: string;
    customAction?: ReactNode;
    connectedCount?: number;
};


export default function IntegrationCard({
    name,
    icon,
    description,
    isConnected,
    isLoading = false,
    isConnecting = false,
    isDisconnecting = false,
    onConnect,
    onDisconnect,
    integrationId,
    customAction,
    connectedCount
}: IntegrationCardProps) {
    const { t } = useTranslation();
    const permission = usePermissionStore((state) => state.permissions);
    const searchParams = useSearch({ strict: false }) as { highlight?: string };
    const highlight = (searchParams?.highlight || "").toLowerCase();
    const isHighlighted = !!highlight && !!integrationId && integrationId.toLowerCase() === highlight;

    const getButtonText = (moduleName: string) => {
        if (isLoading) return t('software_integration.checking');
        if (isConnecting) return t('software_integration.connecting');
        if (isDisconnecting) return t('software_integration.disconnecting');

        // Special case for modules that open a dialog
        const needsDetails = ["Twilio", "SMTP & IMAP", "Shopify"].includes(moduleName);
        if (isConnected && needsDetails) return t('software_integration.view_details');

        return isConnected ? t('software_integration.disconnect') : t('software_integration.connect');
    };

    return (
        <Card
            className={cn(
                "flex flex-col h-full transition-all duration-200 rounded-xl overflow-hidden bg-white",
                isHighlighted
                    ? "border-2 border-[var(--crm-btn-color)] shadow-xl"
                    : "border border-slate-200 shadow-sm hover:shadow-md"
            )}
        >
            <CardContent className="flex flex-col px-6 h-full">
                {/* Header Section: Icon and Status Badge */}
                <div className="flex justify-between items-start mb-4">
                    <div className={`p-3 rounded-xl shadow-sm border ${integrationId === "whatsapp"
                        ? "bg-[#fff] text-white border-transparent"
                        : "bg-white text-slate-600 border-slate-100"
                        }`}>
                        <div className="w-8 h-8 flex items-center justify-center [&>img]:w-8 [&>img]:h-8 [&>svg]:w-8 [&>svg]:h-8">
                            {icon}
                        </div>
                    </div>

                    {!isLoading && (
                        <div className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase flex items-center gap-1.5 border ${isConnected
                            ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                            : "bg-slate-50 text-slate-500 border-slate-200"
                            }`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? "bg-emerald-500" : "bg-slate-400"}`} />
                            {isConnected ? "CONNECTED" : "NOT CONNECTED"}
                        </div>
                    )}
                </div>

                {/* Content Section */}
                <div className="flex-grow flex flex-col">
                    <h3 className="text-lg font-bold text-slate-900 mb-2">
                        {name}
                    </h3>
                    <div className="text-slate-500 text-sm leading-relaxed mb-0">
                        {description}
                    </div>

                    {/* Connected Accounts Badge - Only if connected and count > 0 */}
                    {isConnected && (connectedCount !== undefined && connectedCount > 0) && (
                        <div className="mt-3">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold border border-blue-100">
                                <User className="w-3.5 h-3.5" />
                                {connectedCount} {connectedCount === 1 ? (t('integrations.common.account') || 'Account') : (t('integrations.common.accounts') || 'Accounts')}
                            </div>
                        </div>
                    )}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100">
                    {customAction ? (
                        customAction
                    ) : (
                        permission.includes('settings.software_integration.add') && (
                            <Button
                                onClick={isConnected ? onDisconnect : onConnect}
                                disabled={isLoading || isConnecting || isDisconnecting}
                                variant={isConnected ? "secondary" : "default"}
                                className={cn(
                                    "w-full h-10 font-medium rounded-lg transition-all",
                                    !isConnected
                                        ? "bg-primary hover:bg-primary/90 text-white shadow-sm"
                                        : "bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900",
                                    isHighlighted && "shadow-xl shadow-[var(--crm-btn-color)]/70"
                                )}
                            >
                                {!isLoading && !isConnecting && !isDisconnecting && (
                                    isConnected ? (
                                        ["whatsapp", "google_maps", "stripe", "linqhive", "dropbox", "google_drive"].includes(integrationId || "")
                                            ? <Link2 className="w-4 h-4 mr-2" />
                                            : <Settings className="w-4 h-4 mr-2" />
                                    ) : (
                                        <Link2 className="w-4 h-4 mr-2 opacity-70" />
                                    )
                                )}
                                {isConnected ? (
                                    ["whatsapp", "google_maps", "stripe", "linqhive", "dropbox", "google_drive"].includes(integrationId || "")
                                        ? t('software_integration.disconnect')
                                        : (t('integrations.common.manage_integration') || "Manage Integration")
                                ) : getButtonText(name)}
                            </Button>
                        )
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
