// src/features/upload/components/BulkActionStatsDialog.tsx

import React, { useState, useEffect, useRef } from 'react';
import { Download, Loader2 } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useBulkActionStats, useDownloadBulkActionReport } from '../hooks/useBulkActions';
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination';
import { ColumnDef, useReactTable, getCoreRowModel } from '@tanstack/react-table';
import type { LogEntry, BulkActionStatsResponse } from '../types/bulk-actions.types';
import { CommonTable } from '@/components/common-table/CommonTable';
import { api } from '@/lib/api';
import { useTranslation } from 'react-i18next';
import i18n from '@/i18n';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"

interface BulkActionStatsDialogProps {
    open: boolean;
    onClose: () => void;
    actionId: number | null;
    actionLabel: string;
}

const FileNameWithTooltip = ({ fileName, label }: { fileName: string, label: string }) => {
    const textRef = useRef<HTMLParagraphElement>(null)
    const [isTruncated, setIsTruncated] = useState(false)

    useEffect(() => {
        const element = textRef.current
        if (element) {
            setIsTruncated(element.scrollWidth > element.clientWidth)
        }
    }, [fileName])

    const content = (
        <p ref={textRef} className='text-xs truncate'>
            <strong className='text-gray-400 text-sm'>
                {label}
            </strong>{' '}
            {fileName}
        </p>
    )

    if (isTruncated) {
        return (
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className="cursor-help">
                        {content}
                    </div>
                </TooltipTrigger>
                <TooltipContent>
                    <p className="max-w-xs break-words">
                        {fileName}
                    </p>
                </TooltipContent>
            </Tooltip>
        )
    }

    return content
}

const BulkActionStatsDialog: React.FC<BulkActionStatsDialogProps> = ({
    open,
    onClose,
    actionId,
}) => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<'all' | 'success' | 'warning' | 'error'>('all');
    const [page, setPage] = useState<number>(1);
    const [pageToCursor, setPageToCursor] = useState<Record<number, number | null>>({ 1: null });
    const [currentLogs, setCurrentLogs] = useState<LogEntry[]>([]);
    const [paginationKey, setPaginationKey] = useState(0); // Force refresh key

    const { data: statsResponse, isLoading } = useBulkActionStats(actionId, { lang: i18n.language });
    const downloadReport = useDownloadBulkActionReport();

    const getTypeLabel = (type: string) => {
        if (type === 'create') return t('bulk_actions.table.type.create');
        if (type === 'update') return t('bulk_actions.table.type.update');
        if (type === 'create-or-update') return t('bulk_actions.table.type.create_or_update');
        return type;
    };
    const getStatusLabel = (status: string) => {
        if (status === 'completed') return t('bulk_actions.table.status.completed');
        if (status === 'uploaded') return t('bulk_actions.table.status.uploaded');
        if (status === 'failed') return t('bulk_actions.table.status.failed');
        if (status === 'processing') return t('bulk_actions.table.status.processing');
        if (status === 'Queued' || status === 'queued') return t('bulk_actions.table.status.queued');
        return status;
    };

    // Reset page and force pagination refresh when tab changes
    useEffect(() => {
        setPage(1);
        setPageToCursor({ 1: null });
        setCurrentLogs([]);
        setPaginationKey(prev => prev + 1);
    }, [activeTab]);

    // Reset everything when dialog opens/closes or actionId changes
    useEffect(() => {
        if (open && actionId) {
            setActiveTab('all');
            setPage(1);
            setPageToCursor({ 1: null });
            setCurrentLogs([]);
            setPaginationKey(prev => prev + 1);
        }
    }, [open, actionId]);

    // Function to fetch page data for pagination
    const fetchPageData = async (pageNum: number) => {
        if (!actionId) return { data: [], meta: { last_page: 0, per_page: 25, total: 0 } };

        const params: any = {
            limit: 25, // Backend might use limit
            per_page: 25, // Or per_page
            cursor: pageToCursor[pageNum] || null,
            lang: i18n.language,
        };

        if (activeTab !== 'all') {
            params.status = activeTab;
        }

        const response = await api.contacts.getBulkActionStats(actionId, params);
        const responseData = response.data.data as unknown as BulkActionStatsResponse;

        // Store next cursor for the next page if available
        if (responseData.pagination?.next_cursor) {
            setPageToCursor(prev => ({
                ...prev,
                [pageNum + 1]: responseData.pagination.next_cursor
            }));
        }

        const total = activeTab === 'all'
            ? responseData.totals.total_rows
            : responseData.totals[`${activeTab}_count` as keyof typeof responseData.totals] as number;

        return {
            data: responseData.logs || [],
            meta: {
                total,
                last_page: Math.ceil(total / 25),
                per_page: 25
            },
        };
    };

    const handleDownload = () => {
        if (actionId) {
            downloadReport.mutate(actionId);
        }
    };

    const handleTabChange = (tab: 'all' | 'success' | 'warning' | 'error') => {
        setActiveTab(tab);
    };

    const columns: ColumnDef<LogEntry>[] = [
        {
            accessorKey: 'row_number',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.row')}</p>,
            cell: ({ row }) => (
                <span className="text-sm text-gray-900">{row.original.row_number}</span>
            ),
        },
        {
            accessorKey: 'first_name',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.first_name')}</p>,
            cell: ({ row }) => (
                <span className="text-sm text-gray-900">{row.original.first_name}</span>
            ),
        },
        {
            accessorKey: 'last_name',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.last_name')}</p>,
            cell: ({ row }) => (
                <span className="text-sm text-gray-900">{row.original.last_name}</span>
            ),
        },
        {
            accessorKey: 'email',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.email')}</p>,
            cell: ({ row }) => (
                <span className="text-sm text-gray-900">{row.original.email}</span>
            ),
        },
        {
            accessorKey: 'status',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.status')}</p>,
            cell: ({ row }) => (
                <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${row.original.status === 'success'
                        ? 'bg-green-100 text-green-800'
                        : row.original.status === 'warning'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                >
                    {row.original.status}
                </span>
            ),
        },
        {
            accessorKey: 'message',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.message')}</p>,
            cell: ({ row }) => (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <span
                            className="text-sm text-gray-900 truncate block max-w-xs w-fit"
                        >
                            {row.original.message}
                        </span>
                    </TooltipTrigger>
                    <TooltipContent>
                        {row.original.message}
                    </TooltipContent>
                </Tooltip>
            ),
        },
        {
            accessorKey: 'created_at',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.created_at')}</p>,
            cell: ({ row }) => (
                <span className="text-sm text-gray-900">{row.original.created_at}</span>
            ),
        },
    ];

    const table = useReactTable({
        data: currentLogs,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-h-[80vh] overflow-hidden flex flex-col bg-white sm:max-w-[80%] p-4 sm:p-6">
                <DialogHeader className="flex flex-row items-center justify-between pb-4">
                    <DialogTitle className="text-xl font-bold">
                        {t('bulk_actions.stats.header.title')}
                    </DialogTitle>
                </DialogHeader>

                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                    </div>
                ) : statsResponse ? (
                    <div className="flex-1 overflow-auto">
                        <div className='flex items-center gap-8 justify-start'>
                            {/* Statistics Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 w-full gap-4 mb-6 min-h-[128px]">
                                <div className="p-4 bg-gray-50 rounded-lg">
                                    <h3 className="text-lg font-semibold mb-2">
                                        {t('bulk_actions.stats.upload_details.title')}
                                    </h3>
                                    <FileNameWithTooltip
                                        fileName={statsResponse.upload.file_name}
                                        label={t('bulk_actions.stats.upload_details.file')}
                                    />
                                    <p className='text-xs'>
                                        <strong className='text-gray-400 text-sm'>
                                            {t('bulk_actions.stats.upload_details.type')}:
                                        </strong>{' '}
                                        {getTypeLabel(statsResponse.upload.type)}
                                    </p>
                                    <p className='text-xs'>
                                        <strong className='text-gray-400 text-sm'>
                                            {t('bulk_actions.stats.upload_details.status')}:
                                        </strong>{' '}
                                        {getStatusLabel(statsResponse.totals.processing_status)}
                                    </p>
                                </div>
                                <div className="bg-white border rounded-lg p-4">
                                    <p className="text-sm text-gray-600 mb-1">
                                        {t('bulk_actions.stats.cards.total_rows')}
                                    </p>
                                    <p className="text-3xl font-bold text-gray-900">{statsResponse.totals.total_rows}</p>
                                </div>
                                <div className="bg-white border rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="text-sm text-gray-600">
                                            {t('bulk_actions.stats.cards.success')}
                                        </p>
                                        <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-1 rounded">
                                            {statsResponse.totals.success_percentage}%
                                        </span>
                                    </div>
                                    <p className="text-3xl font-bold text-green-600">{statsResponse.totals.success_count}</p>
                                </div>
                                <div className="bg-white border rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="text-sm text-gray-600">
                                            {t('bulk_actions.stats.cards.warning')}
                                        </p>
                                        <span className="text-xs font-semibold text-yellow-600 bg-yellow-50 px-2 py-1 rounded">
                                            {statsResponse.totals.warning_percentage}%
                                        </span>
                                    </div>
                                    <p className="text-3xl font-bold text-yellow-600">{statsResponse.totals.warning_count}</p>
                                </div>
                                <div className="bg-white border rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="text-sm text-gray-600">
                                            {t('bulk_actions.stats.cards.error')}
                                        </p>
                                        <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-1 rounded">
                                            {statsResponse.totals.error_percentage}%
                                        </span>
                                    </div>
                                    <p className="text-3xl font-bold text-red-600">{statsResponse.totals.error_count}</p>
                                </div>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="flex gap-6 border-b mb-4">
                            <button
                                onClick={() => handleTabChange('all')}
                                className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'all'
                                    ? 'text-blue-600 border-b-2 border-blue-600'
                                    : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                {t('bulk_actions.stats.tabs.all')} ({statsResponse.totals.total_rows})
                            </button>
                            <button
                                onClick={() => handleTabChange('success')}
                                className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'success'
                                    ? 'text-blue-600 border-b-2 border-blue-600'
                                    : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                {t('bulk_actions.stats.tabs.success')} ({statsResponse.totals.success_count})
                            </button>
                            <button
                                onClick={() => handleTabChange('warning')}
                                className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'warning'
                                    ? 'text-blue-600 border-b-2 border-blue-600'
                                    : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                {t('bulk_actions.stats.tabs.warning')} ({statsResponse.totals.warning_count})
                            </button>
                            <button
                                onClick={() => handleTabChange('error')}
                                className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'error'
                                    ? 'text-blue-600 border-b-2 border-blue-600'
                                    : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                {t('bulk_actions.stats.tabs.error')} ({statsResponse.totals.error_count})
                            </button>
                        </div>

                        {/* Table */}
                        <div className="border rounded-lg overflow-hidden">
                            <CommonTable<LogEntry>
                                columns={columns}
                                data={currentLogs}
                                emptyState={
                                    <div className="text-center py-8 text-gray-500">
                                        {t('bulk_actions.stats.empty', {
                                            tab: t(`bulk_actions.stats.tabs.${activeTab}`),
                                        })}
                                    </div>
                                }
                            />
                        </div>
                        {/* New Pagination */}
                        <DataTableNewPagination
                            key={`${actionId}-${activeTab}-${paginationKey}`}
                            table={table}
                            page={page}
                            setPage={setPage}
                            fetchPage={fetchPageData}
                            onPageData={setCurrentLogs}
                            moduleKey={`bulk-action-logs-${activeTab}-${actionId}`}
                            usePageMeta={true}
                        />

                        {/* Download Button - Sticky */}
                        <div className="sticky bottom-0 bg-white border-t mt-6 pt-4 flex justify-start">
                            <Button
                                onClick={handleDownload}
                                disabled={downloadReport.isPending}
                                className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white"
                            >
                                {downloadReport.isPending ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        {t('bulk_actions.stats.download.downloading')}
                                    </>
                                ) : (
                                    <>
                                        <Download className="mr-2 h-4 w-4" />
                                        {t('bulk_actions.stats.download.button')}
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-8 text-gray-500">
                        {t('bulk_actions.stats.no_data')}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default BulkActionStatsDialog;