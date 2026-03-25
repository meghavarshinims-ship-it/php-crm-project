import { useEffect, useState } from "react";
import IntegrationCard from "./IntegrationCard";
import Linqhive from "@/assets/sites/linqhive.svg";
import { createLinqhiveAccount, disconnectLinqhiveAccount, getLinqhiveStatus, syncLinqhiveProfile } from "@/api/sites";
import { toast } from "sonner";
import { Loader2, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

const LinqhiveCard = () => {
    const { t } = useTranslation();
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<any | null>(null);
    const [disconnectModalOpen, setDisconnectModalOpen] = useState(false);
    const [disconnectLoading, setDisconnectLoading] = useState(false);
    const [profileLinks, setProfileLinks] = useState<{ personal_profile_link?: string; business_profile_link?: string }>({});

    useEffect(() => {
        const fetchStatus = async () => {
            try {
                const res = await getLinqhiveStatus();
                setStatus(res);
                if (res?.status === "created") {
                    setProfileLinks({
                        personal_profile_link: res.personal_profile_link || res.personal_link || res.data?.personal_profile_link || "",
                        business_profile_link: res.business_profile_link || res.business_link || res.data?.business_profile_link || "",
                    });
                }
            } catch (error) {
                console.error("Linqhive status error:", error);
            }
        };
        fetchStatus();
    }, []);

    const handleCreateClick = async () => {
        if (loading) return;
        setLoading(true);
        try {
            if (!status?.exists || status?.status === "disconnected") {
                await createLinqhiveAccount();
                toast.success(t('integrations.linqhive.config_saved'), { duration: 3000 });
                handleSyncProfile();
                const updatedStatus = await getLinqhiveStatus();
                setStatus(updatedStatus);
            } else if (status?.exists && status?.status !== "disconnected") {
                const syncResult = await syncLinqhiveProfile();
                setProfileLinks(syncResult);
                toast.success(t('common.loading'), { duration: 3000 });
                if (status?.sso_url) window.open(status.sso_url, "_blank", "noopener,noreferrer");
            }
        } catch (error) {
            toast.error(t('integrations.common.something_went_wrong'), { duration: 3000 });
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDisconnect = async () => {
        setDisconnectLoading(true);
        try {
            await disconnectLinqhiveAccount();
            toast.success(t('integrations.linqhive.config_deleted'), { duration: 3000 });
            setStatus({ exists: false });
            setProfileLinks({});
            setDisconnectModalOpen(false);
        } catch (error) {
            toast.error(t('integrations.linqhive.delete_failed'), { duration: 3000 });
            console.error(error);
        } finally {
            setDisconnectLoading(false);
        }
    };

    const handleSyncProfile = async () => {
        try {
            const syncResult = await syncLinqhiveProfile();
            setProfileLinks(syncResult);
            toast.success(t('common.loading'), { duration: 3000 });
        } catch (error) {
            toast.error(t('integrations.common.something_went_wrong'), { duration: 3000 });
            console.error(error);
        }
    };

    return (
        <>
            <IntegrationCard
                name={t('integrations.linqhive.name')}
                icon={<img src={Linqhive} alt="Linqhive" className="w-10 h-10" />}
                description={
                    <div className="space-y-3">
                        <p>{t('integrations.linqhive.description')}</p>

                        {(profileLinks.personal_profile_link || profileLinks.business_profile_link) && (
                            <div className="flex gap-4 py-1">
                                {profileLinks.personal_profile_link && (
                                    <a href={profileLinks.personal_profile_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                                        <ExternalLink size={14} /> {t('integrations.linqhive.personal_profile')}
                                    </a>
                                )}
                                {profileLinks.business_profile_link && (
                                    <a href={profileLinks.business_profile_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                                        <ExternalLink size={14} /> {t('integrations.linqhive.business_profile')}
                                    </a>
                                )}
                            </div>
                        )}

                        {status?.exists && status?.status === "created" && (
                            <Button variant="outline" size="sm" className="h-8 text-xs font-semibold px-3" onClick={handleSyncProfile}>
                                {t('integrations.linqhive.sync_profile')}
                            </Button>
                        )}
                    </div>
                }
                isConnected={status?.exists && status?.status === "created"}
                isLoading={status === null}
                onConnect={handleCreateClick}
                onDisconnect={() => setDisconnectModalOpen(true)}
                isConnecting={loading}
                integrationId="linqhive"
            />

            <Dialog open={disconnectModalOpen} onOpenChange={setDisconnectModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{t('integrations.common.delete_confirmation')}</DialogTitle>
                        <DialogDescription>{t('integrations.common.confirm_delete')}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline" disabled={disconnectLoading}>{t('integrations.common.cancel')}</Button></DialogClose>
                        <Button variant="destructive" onClick={handleDisconnect} disabled={disconnectLoading}>
                            {disconnectLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t('software_integration.disconnecting')}</> : t('software_integration.disconnect')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default LinqhiveCard;
