import { ColumnDef } from '@tanstack/react-table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Check, EllipsisVertical, Loader2, PencilLine, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useTranslation } from "react-i18next";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/lib/toast-utils';
import { deleteReportSchedule, toggleReportScheduleStatus } from '@/api/reportScheduleApi';
import { formatDate } from '@/lib/utils';

export interface ReportSchedule {
    id: number;
    tenant_id: number;
    report_name?: string;
    report_type: string;
    duration_type: string;
    send_via: string;
    recipients: number[];
    last_sent_at: string | null;
    next_run_at: string | null;
    is_active: boolean;
}

export const getReportScheduleColumns = ({
    onStatusChangeSuccess,
    onDeleteSuccess
}: any): ColumnDef<ReportSchedule, any>[] => {
    const { t } = useTranslation();

    return [
        {
            accessorKey: 'report_name',
            header: () => <div className="pl-2 font-semibold">{t('report_schedule.fields.report_name', 'Report Name')}</div>,
            cell: ({ row }) => (
                <div className="flex items-center gap-4 pl-2 font-semibold text-sm">
                    {row.original.report_name || '-'}
                </div>
            ),
        },
        {
            accessorKey: 'report_type',
            header: () => <div className="pl-2 font-semibold">{t('report_schedule.fields.report_type', 'Report Type')}</div>,
            cell: ({ row }) => (
                <div className="flex items-center gap-4 pl-2 font-semibold text-sm capitalize">
                    {row.original.report_type}
                </div>
            ),
        },
        {
            accessorKey: 'duration_type',
            header: () => <div className="font-semibold">{t('report_schedule.fields.duration_type', 'Duration Type')}</div>,
            cell: ({ row }) => <div className="text-xs text-muted-foreground capitalize">{row.original.duration_type}</div>,
        },
        {
            accessorKey: 'send_via',
            header: () => <div className="font-semibold">{t('report_schedule.fields.send_via', 'Send Via')}</div>,
            cell: ({ row }) => <div className="text-xs text-muted-foreground capitalize">{row.original.send_via}</div>,
        },
        {
            accessorKey: 'next_run_at',
            header: () => <div className="font-semibold">{t('report_schedule.fields.next_run_at', 'Next Run At')}</div>,
            cell: ({ row }) => {
                const date = row.original.next_run_at;
                return <div className="text-xs text-muted-foreground">{formatDate(date)}</div>;
            },
        },
        {
            accessorKey: "is_active",
            header: () => <div className="font-semibold w-[100px]">{t("common.status")}</div>,
            cell: ({ row }) => {
                const isActive = row.original.is_active;
                return (
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <span
                            className={`w-2 h-2 rounded-full ${isActive ? "bg-green-500" : "bg-red-500"
                                }`}
                        ></span>
                        {isActive ? t("common.active") : t("common.inactive")}
                    </div>
                );
            },
            size: 100,
        },
        {
            id: "actions",
            header: () => <div className="font-semibold">{t('common.action')}</div>,
            cell: ({ row }: any) => {
                const schedule = row.original;
                const { identifier } = useParams({ strict: false }) as any;
                const navigate = useNavigate();
                const [popoverOpen, setPopoverOpen] = useState(false);
                const [dialogOpen, setDialogOpen] = useState(false);
                const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
                const [loading, setLoading] = useState(false);
                const isActive = schedule.is_active;

                const onEdit = () => {
                    navigate({ to: `/${identifier}/report-schedules/edit/${schedule.id}` });
                    setPopoverOpen(false);
                };

                const handleToggleStatus = async () => {
                    setLoading(true);
                    try {
                        await toggleReportScheduleStatus(schedule.id);
                        const newStatus = !isActive;
                        onStatusChangeSuccess?.(schedule.id, newStatus);
                        toast.success(t("report_schedule.messages.status_updated", "Status updated successfully"), { duration: 3000 });
                    } catch (error) {
                        toast.error(t("report_schedule.messages.status_update_failed", "Failed to update status"), { duration: 3000 });
                    } finally {
                        setLoading(false);
                        setDialogOpen(false);
                        setPopoverOpen(false);
                    }
                };

                const handleDelete = async () => {
                    setLoading(true);
                    try {
                        await deleteReportSchedule(schedule.id);
                        onDeleteSuccess?.();
                        toast.success(t("report_schedule.messages.deleted", "Deleted successfully"), { duration: 3000 });
                    } catch (error) {
                        toast.error(t("report_schedule.messages.delete_failed", "Failed to delete"), { duration: 3000 });
                    } finally {
                        setLoading(false);
                        setDeleteDialogOpen(false);
                        setPopoverOpen(false);
                    }
                };

                return (
                    <div className="relative flex items-center w-full" onClick={(e) => e.stopPropagation()}>
                        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                            <PopoverTrigger asChild>
                                <Button size="icon" variant="ghost" aria-label="Open action menu">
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
                                                    {isActive ? t("common.inactivate") : t("common.activate")} {t('report_schedule.title', 'Report Schedule')}
                                                </DialogTitle>
                                                <DialogDescription>
                                                    {t("common.are_you_sure_u_want_to")} {isActive ? t("common.inactivate") : t("common.activate")} this schedule?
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
                                                <DialogTitle>{t('common.delete')} {t('report_schedule.title', 'Report Schedule')}</DialogTitle>
                                                <DialogDescription>
                                                    {t("common.are_you_sure_u_want_to")} delete this schedule? This action cannot be undone.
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
