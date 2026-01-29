import { useState, useEffect } from "react";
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

    const fetchShopifyDetails = async () => {
        try {
            const response = await getShopifyDetails()
            const details = response?.data?.[0] || response?.data; // Support nested or direct data

            if (details) {
                // If details is an object and has keys, it's connected
                const isDetailsValid = typeof details === 'object' && Object.keys(details).length > 0;

                if (isDetailsValid) {
                    setIsConnected(true)
                    setConfig(details)
                    useConnectionStatusStore.getState().setShopifyConfig(details)
                    useConnectionStatusStore.getState().setShopifyConnectionStatus(true)
                } else {
                    setIsConnected(false)
                    useConnectionStatusStore.getState().setShopifyConfig({})
                    useConnectionStatusStore.getState().setShopifyConnectionStatus(false)
                }
            } else {
                setIsConnected(false)
                useConnectionStatusStore.getState().setShopifyConfig({})
                useConnectionStatusStore.getState().setShopifyConnectionStatus(false)
            }
        } catch (error) {
            console.error('Error fetching Shopify details:', error)
            setIsConnected(false)
            useConnectionStatusStore.getState().setShopifyConnectionStatus(false)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchShopifyDetails()
    }, [])

    useEffect(() => {
        fetchShopifyDetails()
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
