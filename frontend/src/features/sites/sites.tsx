import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import edificeCover from "@/assets/sites/edificecover.svg";
import edifice from "@/assets/sites/edifice.svg";
import { createEdificeAccount, disconnectEdificeAccount, getEdificeStatus } from "@/api/sites";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { usePermissionStore } from "@/stores/permissionStore";
import { useTranslation } from "react-i18next";


const EdificeCard = () => {
    const { t } = useTranslation();
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<any | null>(null);
    const [disconnectModalOpen, setDisconnectModalOpen] = useState(false);
    const [disconnectLoading, setDisconnectLoading] = useState(false);

    useEffect(() => {
        const fetchStatus = async () => {
            try {
                const res = await getEdificeStatus();
                setStatus(res);
            } catch (error) {
                console.error("Edifice status error:", error);
            }
        };
        fetchStatus();
    }, []);

    const handleCreateClick = async () => {
        if (loading) return;
        setLoading(true);
        try {
            if (!status?.exists || status?.status === "disconnected") {
                await createEdificeAccount();
                toast.success(t("sites.edifice_success_message"), { duration: 3000});
                const newStatus = await getEdificeStatus();
                setStatus(newStatus);
            } else if (status?.exists && status?.status !== "disconnected") {
                if (status?.sso_url) window.open(status.sso_url, "_blank", "noopener,noreferrer");
                else toast.error(t("sites.sso_error_message"), { duration: 3000});
            }
        } catch (error) {
            toast.error(t("sites.failed_process_request"), { duration: 3000});
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDisconnect = async () => {
        setDisconnectLoading(true);
        try {
            await disconnectEdificeAccount();
            toast.success(t("sites.disconnect_success"), { duration: 3000});
            setStatus({ exists: false });
            setDisconnectModalOpen(false);
        } catch (error) {
            toast.error(t("sites.disconect_failure"), { duration: 3000});
            console.error(error);
        } finally {
            setDisconnectLoading(false);
        }
    };
const permission = usePermissionStore((state) => state.permissions);
    return (
        <>
            <Card className="flex-1 flex flex-col bg-white rounded-lg px-4 ml-0 sm:ml-3">
                <div className="flex-shrink-0 flex items-center justify-center md:w-48 m-auto">
                    <img src={edificeCover} alt="Edifice Cover" />
                </div>
                <div className="flex flex-col">
                    <CardHeader className="px-3">
                        <img src={edifice} alt="Edifice Logo" className="mb-4 md:mb-0" />
                        <CardTitle className="text-md font-bold">{t("sites.edifice_title")}</CardTitle>
                        <CardDescription className="text-sm">
                            {t("sites.edifice_description")}
                        </CardDescription>
                    </CardHeader>
                    {permission.includes('sites.add') && 
                    <CardContent className="mt-4 px-3">
                        <Button
                            className="w-full bg-white hover:bg-black text-black hover:text-white border shadow-sm"
                            onClick={handleCreateClick}
                            disabled={loading}
                        >
                            {status === null
                                ? t('common.loading')
                                : !status.exists || status.status === "disconnected"
                                    ? t("sites.create_your_website")
                                    :  t("sites.login_with_edifice")}
                        </Button>

                        {status?.exists && status?.status === "created" && (
                            <Button
                                size="sm"
                                variant="outline"
                                className="text-xs px-2 py-1 h-8 bg-red-600 text-white hover:bg-red-700 mt-3 w-full hover:text-white"
                                onClick={() => setDisconnectModalOpen(true)}
                            >
                                {t("sites.disconnect")}
                            </Button>
                        )}
                    </CardContent>
                }
                </div>
            </Card>

            {/* Disconnect Dialog */}
            <Dialog open={disconnectModalOpen} onOpenChange={setDisconnectModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{t("sites.confirm_disconnect")}</DialogTitle>
                        <DialogDescription>
                            {t("sites.disconnect_confirmation")}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" disabled={disconnectLoading}>{t("common.cancel")}</Button>
                        </DialogClose>
                        <Button variant="destructive" onClick={handleDisconnect} disabled={disconnectLoading}>
                            {disconnectLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {t("sites.disconnecting")}
                                </>
                            ) : (
                                t("sites.disconnect")
                            )}                        
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default EdificeCard;
