import { ColumnDef } from '@tanstack/react-table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Check, EllipsisVertical, Loader2, PencilLine, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useTranslation } from "react-i18next";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/lib/toast-utils';
import { deleteNotificationTrigger, updateNotificationTrigger } from '@/api/notificationTriggers';

export interface NotificationTrigger {
    id: number;
    column_name: string;
    sent_type: string;
    recursive: boolean;
    employee_id: number;
    days: number;
    record_status: number | boolean;
    notification_title: string;
    notification_description: string;
}

export const getNotificationTriggerColumns = ({
    onStatusChangeSuccess,
    onDeleteSuccess
}: any): ColumnDef<NotificationTrigger, any>[] => {
    const { t } = useTranslation();

    return [
        {
            accessorKey: 'notification_title',
            header: () => <div className="pl-2 font-semibold w-[200px]">{t('notification_trigger.title')}</div>,
            cell: ({ row }) => (
                <div className="flex items-center gap-4 pl-2 font-semibold text-sm">
                    {row.original.notification_title}
                </div>
            ),
            size: 200,
        },
        {
            accessorKey: 'column_name',
            header: () => <div className="font-semibold">{t('notification_trigger.column_name')}</div>,
            cell: ({ row }) => <div className="text-xs text-muted-foreground">{row.original.column_name}</div>,
        },
        {
            accessorKey: 'sent_type',
            header: () => <div className="font-semibold">{t('notification_trigger.sent_type')}</div>,
            cell: ({ row }) => <div className="text-xs text-muted-foreground">{row.original.sent_type}</div>,
        },
        {
            accessorKey: 'days',
            header: () => <div className="font-semibold">{t('notification_trigger.days')}</div>,
            cell: ({ row }) => <div className="text-xs text-muted-foreground">{row.original.days}</div>,
        },
        {
            accessorKey: "record_status",
            header: () => <div className="font-semibold w-[100px]">{t("common.status")}</div>,
            cell: ({ row }) => {
                const isActive = row.original.record_status === 1 || row.original.record_status === true;
                return (
                    // <div className="text-xs text-muted-foreground flex items-center gap-1">
                    //     <span
                    //         className={`w-2 h-2 rounded-full ${isActive ? "bg-green-500" : "bg-red-500"
                    //             }`}
                    //     ></span>
                    //     {isActive ? t("common.active") : t("common.inactive")}
                    // </div>
                    <div className={`inline-block px-2 py-1 rounded-sm text-xs font-semibold ${isActive ? "bg-[#E3F8EA] text-[#2AAE6C]" : "bg-[#FDE9EA] text-[#ED4C5C]"}`}>
                        {isActive ? t("common.active") : t("common.inactive")}
                    </div>
                );
            },
            size: 100,
        },
        {
            id: "action",
            header: () => <div className="font-semibold">{t('common.action')}</div>,
            cell: ({ row }: any) => {
                const trigger = row.original;
                const { identifier } = useParams({ strict: false }) as any;
                const navigate = useNavigate();
                const [popoverOpen, setPopoverOpen] = useState(false);
                const [dialogOpen, setDialogOpen] = useState(false);
                const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
                const [loading, setLoading] = useState(false);
                const isActive = trigger.record_status === 1 || trigger.record_status === true;
                const { t } = useTranslation();

                const onEdit = () => {
                    navigate({ to: `/${identifier}/notification-triggers/edit/${trigger.id}` });
                    setPopoverOpen(false);
                };

                const handleToggleStatus = async () => {
                    setLoading(true);
                    try {
                        const newStatus = isActive ? 0 : 1;
                        await updateNotificationTrigger(trigger.id, { ...trigger, record_status: newStatus });
                        onStatusChangeSuccess?.(trigger.id, newStatus);
                        toast.success("Status updated successfully", { duration: 3000 });
                    } catch (error) {
                        toast.error("Status update failed", { duration: 3000 });
                    } finally {
                        setLoading(false);
                        setDialogOpen(false);
                        setPopoverOpen(false);
                    }
                };

                const handleDelete = async () => {
                    setLoading(true);
                    try {
                        await deleteNotificationTrigger(trigger.id);
                        onDeleteSuccess?.();
                        toast.success("Deleted successfully", { duration: 3000 });
                    } catch (error) {
                        toast.error("Delete failed", { duration: 3000 });
                    } finally {
                        setLoading(false);
                        setDeleteDialogOpen(false);
                        setPopoverOpen(false);
                    }
                };

                return (
                    <div className="relative flex items-center w-full">
                        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                            <PopoverTrigger asChild>
                                <Button size="icon" variant="ghost" aria-label="Open action menu" onClick={(e) => {
                                    e.stopPropagation();
                                    setPopoverOpen(!popoverOpen);
                                }}>
                                    <EllipsisVertical className="w-4 h-4" />
                                </Button>
                            </PopoverTrigger>

                            <PopoverContent className="w-[155px] p-0 right-0 absolute" align="end">
                                <div className="flex flex-col w-full">
                                    <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-semibold text-[#64748B]"
                                        onClick={onEdit}
                                    >
                                        <PencilLine className="w-5 h-5 text-muted-foreground" />
                                        {t('common.edit')}
                                    </button>

                                    <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4 text-sm font-semibold text-[#64748B]"
                                        onClick={() => setDialogOpen(true)}
                                    >
                                        {isActive ? <X className="w-5 h-5 text-muted-foreground" /> : <Check className="w-5 h-5 text-muted-foreground" />}
                                        {isActive ? t("common.inactivate") : t("common.activate")}
                                    </button>

                                    <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4 text-sm font-semibold text-red-500"
                                        onClick={() => setDeleteDialogOpen(true)}
                                    >
                                        <Trash2 className="w-5 h-5 text-red-500" />
                                        {t("common.delete")}
                                    </button>

                                    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                                        <DialogContent className="sm:max-w-[425px]">
                                            <DialogHeader>
                                                <DialogTitle>
                                                    {isActive ? t("common.inactivate") : t("common.activate")} {t('notification_trigger.title')}
                                                </DialogTitle>
                                                <DialogDescription>
                                                    {t("common.are_you_sure_u_want_to")} {isActive ? t("common.inactivate") : t("common.activate")} this notification trigger?
                                                </DialogDescription>
                                            </DialogHeader>
                                            <DialogFooter>
                                                <DialogClose asChild>
                                                    <Button variant="outline" disabled={loading}>{t("common.cancel")}</Button>
                                                </DialogClose>
                                                <Button onClick={handleToggleStatus} variant={isActive ? "destructive" : "default"} disabled={loading}>
                                                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                                    {isActive ? t("common.inactivate") : t("common.activate")}
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>

                                    <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                                        <DialogContent className="sm:max-w-[425px]">
                                            <DialogHeader>
                                                <DialogTitle>{t('common.delete')} {t('notification_trigger.title')}</DialogTitle>
                                                <DialogDescription>
                                                    {t("common.are_you_sure_u_want_to")} delete this trigger? This action cannot be undone.
                                                </DialogDescription>
                                            </DialogHeader>
                                            <DialogFooter>
                                                <DialogClose asChild>
                                                    <Button variant="outline" disabled={loading}>{t("common.cancel")}</Button>
                                                </DialogClose>
                                                <Button onClick={handleDelete} variant="destructive" disabled={loading}>
                                                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                                    {t("common.delete")}
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                );
            },
        }
    ];
};
