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
                name="Google Maps"
                icon={<img src={GoogleMapsIcon} alt="Google Maps" className="w-10 h-10" />}
                description={
                    <>
                        Integrate <b>Google Maps</b> for route planning and geocoding.
                        If not connected, the system will use OpenFreeMap.
                    </>
                }
                isConnected={isConnected}
                isLoading={loading}
                credentials={{
                    account: "Google Maps API",
                    quality: (
                        <span className="text-xs px-2 py-1 rounded-full text-green-600 bg-green-100">
                            {t('integrations.status.active')}
                        </span>
                    ),
                    status: "active",
                }}
                onConnect={() => setOpen(true)}
                onDisconnect={() => setViewOpen(true)}
                isConnecting={isConnecting}
                isDisconnecting={isDisconnecting}
                expiryDate=""
            />

            {/* Connect Dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Connect Google Maps</DialogTitle>
                        <DialogDescription>
                            Enter your Google Maps API Key. You can generate one in the Google Cloud Console.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="api-key">API Key</Label>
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
                        <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                        <Button onClick={handleConnect} disabled={isConnecting}>
                            {isConnecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Connect
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Disconnect/View Dialog */}
            <Dialog open={viewOpen} onOpenChange={setViewOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Google Maps Integration</DialogTitle>
                        <DialogDescription>
                            Your Google Maps integration is active.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <p className="text-sm text-muted-foreground">
                            Disconnecting will revert the Route Planner to use OpenFreeMap.
                        </p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setViewOpen(false)}>Close</Button>
                        <Button variant="destructive" onClick={handleDisconnect} disabled={isDisconnecting}>
                            {isDisconnecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Disconnect
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
