import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import LinqhiveCover from "@/assets/sites/linqhivecover.svg";
import Linqhive from "@/assets/sites/linqhive.svg";
import { createLinqhiveAccount, disconnectLinqhiveAccount, getLinqhiveStatus, syncLinqhiveProfile } from "@/api/sites";
import { toast } from "sonner";
import { Loader2, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { usePermissionStore } from "@/stores/permissionStore";
import { Link2 } from "lucide-react"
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
                await createLinqhiveAccount();  // no need to assign to newStatus
                toast.success(t('software_integration.linqhive.config_saved'));
                handleSyncProfile();
                const updatedStatus = await getLinqhiveStatus();
                setStatus(updatedStatus);
                // setProfileLinks({
                //     personal_profile_link: updatedStatus.personal_profile_link || "",
                //     business_profile_link: updatedStatus.business_profile_link || "",
                // });
            } else if (status?.exists && status?.status !== "disconnected") {
                const syncResult = await syncLinqhiveProfile();
                setProfileLinks(syncResult);
                toast.success(t('software_integration.common.loading'));
                if (status?.sso_url) window.open(status.sso_url, "_blank", "noopener,noreferrer");
            }
        } catch (error) {
            toast.error(t('software_integration.common.something_went_wrong'));
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDisconnect = async () => {
        setDisconnectLoading(true);
        try {
            await disconnectLinqhiveAccount();
            toast.success(t('software_integration.linqhive.config_deleted'));
            setStatus({ exists: false });
            setProfileLinks({});
            setDisconnectModalOpen(false);
        } catch (error) {
            toast.error(t('software_integration.linqhive.delete_failed'));
            console.error(error);
        } finally {
            setDisconnectLoading(false);
        }
    };

    const handleSyncProfile = async () => {
        try {
            const syncResult = await syncLinqhiveProfile();
            setProfileLinks(syncResult);
            toast.success(t('software_integration.common.loading'));
        } catch (error) {
            toast.error(t('software_integration.common.something_went_wrong'));
            console.error(error);
        }
    };
const permission = usePermissionStore((state) => state.permissions);
    return (
        <>
            <Card className="flex-1 flex flex-col bg-white rounded-lg px-4">
                <div className="flex-shrink-0 flex items-center justify-center md:w-48 m-auto">
                    <img src={LinqhiveCover} alt="Linqhive Cover" />
                </div>
                <div className="flex flex-col">
                    <CardHeader className="px-0">
                        <img src={Linqhive} alt="Linqhive Logo" className="mb-4 md:mb-0" />
                        <CardTitle className="text-md font-bold">{t('software_integration.linqhive.name')}</CardTitle>
                        <CardDescription className="text-sm">
                            {t('software_integration.linqhive.description')}
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="mt-3 flex flex-row flex-wrap gap-3 px-0">
                        {permission.includes('settings.software_integration.add') && 
                        <Button
                            className="w-fit bg-white hover:bg-black text-black hover:text-white border shadow-sm"
                            onClick={handleCreateClick}
                            disabled={loading}
                        >
                            {status === null ? t('software_integration.common.loading') : !status.exists || status.status === "disconnected" ? t('software_integration.linqhive.create_website') : t('software_integration.linqhive.login')}
                        </Button>
                        }

                        {status?.exists && status?.status === "created" && (
                            <>
                                <Button variant="outline" className="text-xs px-2 py-1 bg-red-600 text-white hover:bg-red-700 w-fit hover:text-white" onClick={() => setDisconnectModalOpen(true)}><Link2 className="w-5 h-5 mr-2" />{t('software_integration.disconnect')}</Button>
                                <Button variant="outline" className="text-xs px-2 py-1" onClick={handleSyncProfile}>{t('software_integration.linqhive.sync_profile')}</Button>
                            </>
                        )}

                        {/* Profile Links */}
                        {profileLinks.personal_profile_link && (
                            <a href={profileLinks.personal_profile_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 underline w-fit">
                                <ExternalLink size={14} /> {t('software_integration.linqhive.personal_profile')}
                            </a>
                        )}
                        {profileLinks.business_profile_link && (
                            <a href={profileLinks.business_profile_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 underline w-fit">
                                <ExternalLink size={14} /> {t('software_integration.linqhive.business_profile')}
                            </a>
                        )}
                    </CardContent>


                </div>
            </Card>

            {/* Disconnect Dialog */}
            <Dialog open={disconnectModalOpen} onOpenChange={setDisconnectModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{t('software_integration.common.delete_confirmation')}</DialogTitle>
                        <DialogDescription>{t('software_integration.common.confirm_delete')}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline" disabled={disconnectLoading}>{t('software_integration.common.cancel')}</Button></DialogClose>
                        <Button variant="destructive" onClick={handleDisconnect} disabled={disconnectLoading}>
                            {disconnectLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/>{t('software_integration.disconnecting')}</> : t('software_integration.disconnect')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default LinqhiveCard;
