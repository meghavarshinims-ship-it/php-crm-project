import { useState, useEffect } from "react"
import { useTranslation } from "react-i18next"
import IntegrationCard from "./IntegrationCard"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { connectGoogleMaps, disconnectGoogleMaps, getMapConfig } from "@/api/maps"
import GoogleMapsIcon from "@/assets/google-maps.svg"
//import { useConnectionStatusStore } from "@/stores/connectionStatus"
import { Loader2 } from "lucide-react"

export function GoogleMapsConnect() {
    const { t } = useTranslation()
    const [isConnected, setIsConnected] = useState(false)
    const [loading, setLoading] = useState(true)
    const [isConnecting, setConnecting] = useState(false)
    const [isDisconnecting, setDisconnecting] = useState(false)
    const [open, setOpen] = useState(false)
    const [viewOpen, setViewOpen] = useState(false)
    const [apiKey, setApiKey] = useState("")

    useEffect(() => {
        checkStatus()
    }, [])

    const checkStatus = async () => {
        try {
            setLoading(true)
            const config = await getMapConfig()
            if (config.provider === 'google' && config.key) {
                setIsConnected(true)
                // We don't expose the full key usually, but here we just know it's connected
            } else {
                setIsConnected(false)
            }
        } catch (error) {
            console.error("Failed to check maps status:", error)
        } finally {
            setLoading(false)
        }
    }

    const handleConnect = async () => {
        if (!apiKey) {
            toast.error(t('common.required_field'))
            return
        }

        try {
            setConnecting(true)
            await connectGoogleMaps(apiKey)
            toast.success(t('integrations.common.connected_successfully'))
            setIsConnected(true)
            setOpen(false)
            setApiKey("")
        } catch (error: any) {
            console.error("Failed to connect Google Maps:", error)
            toast.error(error.response?.data?.message || t('integrations.common.connection_failed'))
        } finally {
            setConnecting(false)
        }
    }

    const handleDisconnect = async () => {
        try {
            setDisconnecting(true)
            await disconnectGoogleMaps()
            toast.success(t('integrations.common.disconnected_successfully'))
            setIsConnected(false)
            setViewOpen(false)
        } catch (error: any) {
            console.error("Failed to disconnect Google Maps:", error)
            toast.error(t('integrations.common.disconnection_failed'))
        } finally {
            setDisconnecting(false)
        }
    }

    return (
        <>
            <IntegrationCard
                name={t('integrations.google_maps.name')}
                icon={<img src={GoogleMapsIcon} alt="Google Maps" className="w-10 h-10" />}
                description={t('integrations.google_maps.description')}
                isConnected={isConnected}
                isLoading={loading}
                onConnect={() => setOpen(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                integrationId="google_maps"
            />

            {/* Connect Dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('integrations.google_maps.connect_title')}</DialogTitle>
                        <DialogDescription>
                            {t('integrations.google_maps.connect_description')}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="api-key">{t('integrations.google_maps.api_key')}</Label>
                            <Input
                                id="api-key"
                                placeholder="AIza..."
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                type="password"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
                        <Button onClick={handleConnect} disabled={isConnecting}>
                            {isConnecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {t('software_integration.connect')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Disconnect/View Dialog */}
            <Dialog open={viewOpen} onOpenChange={setViewOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('integrations.google_maps.name')}</DialogTitle>
                        <DialogDescription>
                            {t('integrations.google_maps.active_description')}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <p className="text-sm text-muted-foreground">
                            {t('integrations.google_maps.disconnect_warning')}
                        </p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setViewOpen(false)}>{t('common.close')}</Button>
                        <Button variant="destructive" onClick={handleDisconnect} disabled={isDisconnecting}>
                            {isDisconnecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {t('common.disconnect')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
