import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import IntegrationCard from "./IntegrationCard";
import { ConnectShopify } from "../dialogs/ConnectShopify";
import { useConnectionStatusStore } from "@/stores/connectionStatus";
import { getShopifyDetails } from "@/api/shopify";
import ShopifyIcon from "@/assets/shopify.svg"

export function ShopifyConnect() {
    const { t } = useTranslation()
    const [isConnected, setIsConnected] = useState(false)
    const [loading, setLoading] = useState(true)
    const [isConnecting, setConnecting] = useState(false)
    const [isDisconnecting, setDisconnecting] = useState(false)
    const [config, setConfig] = useState(null)
    const [open, setOpen] = useState(false)
    const [viewOpen, setViewOpen] = useState(false)

    const isShopifyOauthConnected = (details: any) => {
        if (!details || typeof details !== "object") return false;

        // Prefer explicit flags if backend provides them
        const explicit =
            details.oauth_success === true ||
            details.is_connected === true ||
            details.connected === true ||
            details.connection_status === "connected" ||
            details.status === "connected" ||
            details.oauth_status === "success";

        if (explicit) return true;

        // Otherwise infer from presence of an access token set after OAuth callback
        const tokenKeys = [
            "access_token",
            "shopify_access_token",
            "oauth_access_token",
            "oauth_token",
            "token",
        ];

        return tokenKeys.some((k) => typeof details?.[k] === "string" && details[k].trim() !== "");
    };

    const fetchShopifyDetails = async () => {
        try {
            const response = await getShopifyDetails()
            const details = response?.data?.[0] || response?.data; // Support nested or direct data

            const validObject = details && typeof details === "object" && Object.keys(details).length > 0 ? details : null;
            const connected = isShopifyOauthConnected(validObject);

            // Store details (if present) for prefilling the connect form, but only treat as "connected"
            // when OAuth is actually completed.
            setConfig(validObject);
            setIsConnected(connected);
            useConnectionStatusStore.getState().setShopifyConfig(validObject || {});
            useConnectionStatusStore.getState().setShopifyConnectionStatus(connected);
        } catch (error) {
            console.error('Error fetching Shopify details:', error)
            setIsConnected(false)
            useConnectionStatusStore.getState().setShopifyConnectionStatus(false)
        } finally {
            setLoading(false)
        }
    }

    const prevConnectingRef = useRef(isConnecting);
    const prevDisconnectingRef = useRef(isDisconnecting);

    useEffect(() => {
        fetchShopifyDetails()

        const handleMessage = (event: MessageEvent) => {
            if (event.data === 'shopify_connected') {
                fetchShopifyDetails()
            }
        }

        window.addEventListener('message', handleMessage)

        return () => {
            window.removeEventListener('message', handleMessage)
        }
    }, [])

    // Only fetch when connection/disconnection completes (changes from true to false)
    // This prevents redundant API calls during the connection process
    useEffect(() => {
        // Check if connection just completed (changed from true to false)
        const connectionJustCompleted = prevConnectingRef.current === true && isConnecting === false;
        // Check if disconnection just completed (changed from true to false)
        const disconnectionJustCompleted = prevDisconnectingRef.current === true && isDisconnecting === false;

        // Update refs for next comparison
        prevConnectingRef.current = isConnecting;
        prevDisconnectingRef.current = isDisconnecting;

        // Only fetch when a process just completed
        if (connectionJustCompleted || disconnectionJustCompleted) {
            // Use a small delay to ensure backend has processed the change
            const timeoutId = setTimeout(() => {
                fetchShopifyDetails()
            }, 500);
            
            return () => clearTimeout(timeoutId);
        }
    }, [isConnecting, isDisconnecting])

    return (
        <>
            <IntegrationCard
                name={t('software_integration.shopify.name') || "Shopify"}
                icon={<img src={ShopifyIcon} alt="Shopify" />}
                description={
                    <>
                        {t('software_integration.shopify.description') || "Connect your Shopify store to sync products from Shopify."}
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: "Shopify Store",
                    quality: (
                        <span className={`text-xs px-2 py-1 rounded-full ${isConnected ? "text-green-600 bg-green-100" : "text-gray-600 bg-gray-100"}`}>
                            {isConnected ? t('software_integration.shopify.active') : t('software_integration.shopify.inactive')}
                        </span>
                    ),
                    status: isConnected ? "active" : "inactive",
                }}
                onConnect={() => setOpen(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                expiryDate={''}
            />
            <ConnectShopify
                configData={config}
                open={open}
                setOpen={setOpen}
                setViewOpen={setViewOpen}
                openView={viewOpen}
                setConnecting={setConnecting}
                setDisconnecting={setDisconnecting}
            />
        </>
    )
}
