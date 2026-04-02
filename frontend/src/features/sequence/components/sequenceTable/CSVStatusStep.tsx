import React, { useState, useEffect } from 'react';
import { ColumnDef, useReactTable, getCoreRowModel } from '@tanstack/react-table';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CommonTable } from '@/components/common-table/CommonTable';
import { DataTableNewPagination } from '@/components/common-table/pagination/DataTableNewPagination';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import i18n from '@/i18n';
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { BulkActionStatsResponse, LogEntry } from '@/features/bulk-actions/types/bulk-actions.types';

interface CSVStatusStepProps {
    uploadId: number;
    onComplete: (contactIds: number[], contactDetails: any[]) => void;
    onBack?: () => void;
}

export const CSVStatusStep: React.FC<CSVStatusStepProps> = ({
    uploadId,
    onComplete,
    onBack,
}) => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<'all' | 'success' | 'warning' | 'error'>('all');
    const [page, setPage] = useState<number>(1);
    const [pageToCursor, setPageToCursor] = useState<Record<number, number | null>>({ 1: null });
    const [currentLogs, setCurrentLogs] = useState<LogEntry[]>([]);
    const [paginationKey, setPaginationKey] = useState(0);
    const [stats, setStats] = useState<BulkActionStatsResponse | null>(null);
    const [isPolling, setIsPolling] = useState(true);

    // Fetch stats and check if processing is complete
    const fetchStats = async () => {
        try {
            const response = await api.contacts.getBulkActionStats(uploadId, { lang: i18n.language });
            const data = response.data.data as unknown as BulkActionStatsResponse;
            setStats(data);

            if (data.totals.processing_status === 'completed' || data.totals.processing_status === 'failed') {
                setIsPolling(false);
            }
        } catch (error) {
            console.error("Failed to fetch stats", error);
        }
    };

    useEffect(() => {
        fetchStats();
        let interval: any;
        if (isPolling) {
            interval = setInterval(fetchStats, 3000);
        }
        return () => clearInterval(interval);
    }, [uploadId, isPolling]);

    // Reset pagination when tab changes
    useEffect(() => {
        setPage(1);
        setPageToCursor({ 1: null });
        setCurrentLogs([]);
        setPaginationKey(prev => prev + 1);
    }, [activeTab]);

    const fetchPageData = async (pageNum: number) => {
        const params: any = {
            limit: 25,
            per_page: 25,
            cursor: pageToCursor[pageNum] || null,
            lang: i18n.language,
        };

        if (activeTab !== 'all') {
            params.status = activeTab;
        }

        try {
            const response = await api.contacts.getBulkActionStats(uploadId, params);
            const responseData = response.data.data as unknown as BulkActionStatsResponse;

            if (responseData.pagination?.next_cursor) {
                setPageToCursor(prev => ({
                    ...prev,
                    [pageNum + 1]: responseData.pagination.next_cursor
                }));
            }

            const total = activeTab === 'all'
                ? responseData.totals.total_rows
                : (responseData.totals as any)[`${activeTab}_count`] || 0;

            return {
                data: responseData.logs || [],
                meta: {
                    total,
                    last_page: Math.ceil(total / 25),
                    per_page: 25
                },
            };
        } catch (error) {
            console.error("Failed to fetch page data", error);
            return { data: [], meta: { total: 0, last_page: 0, per_page: 25 } };
        }
    };

    const columns: ColumnDef<LogEntry>[] = [
        {
            accessorKey: 'row_number',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.row')}</p>,
            cell: ({ row }) => <span className="text-sm text-gray-900">{row.original.row_number}</span>,
        },
        {
            accessorKey: 'first_name',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.first_name')}</p>,
            cell: ({ row }) => <span className="text-sm text-gray-900">{row.original.first_name}</span>,
        },
        {
            accessorKey: 'last_name',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.last_name')}</p>,
            cell: ({ row }) => <span className="text-sm text-gray-900">{row.original.last_name}</span>,
        },
        {
            accessorKey: 'email',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.email')}</p>,
            cell: ({ row }) => <span className="text-sm text-gray-900">{row.original.email}</span>,
        },
        {
            accessorKey: 'status',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.stats.table.columns.status')}</p>,
            cell: ({ row }) => (
                <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${row.original.status === 'success'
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
                        <span className="text-xs text-gray-500 truncate block max-w-[200px] cursor-default">
                            {row.original.message}
                        </span>
                    </TooltipTrigger>
                    <TooltipContent className="z-[100] bg-white border shadow-lg p-2 max-w-xs text-xs text-gray-900">
                        {row.original.message}
                    </TooltipContent>
                </Tooltip>
            ),
        },
    ];

    const table = useReactTable({
        data: currentLogs,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    const handleConfirmImport = async () => {
        try {
            // Fetch all successful logs to get the real CRM contact IDs
            const response = await api.contacts.getBulkActionStats(uploadId, { status: 'success', limit: 100, lang: i18n.language });
            const responseData = response.data.data as unknown as BulkActionStatsResponse;

            // IMPORTANT: Only use contact_id (the real CRM contact ID).
            // Never fall back to log.id — that is the import-log row ID, not a contact ID.
            const successLogs = (responseData.logs || []).filter(
                log => log.status === 'success'
            );
            const contactIds = successLogs
                .map(log => Number(log.contact_id))
                .filter(id => id > 0);

            // Pass the real contact IDs and the log details for display
            onComplete(contactIds, successLogs);
        } catch (error) {
            console.error("Failed to confirm import", error);
            onComplete([], []);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div>
                    <h3 className="text-lg font-bold text-gray-900">{t('sequence.contact_import_status')}</h3>
                    <p className="text-sm text-gray-500">{t('sequence.checking_csv_data_for_any_validation_issues')}</p>
                </div>
                {isPolling && (
                    <div className="flex items-center gap-2 text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full text-xs font-semibold animate-pulse">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t('billing.processing')}
                    </div>
                )}
            </div>

            {stats && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                        { label: t('bulk_actions.stats.cards.total_rows'), value: stats.totals.total_rows, color: 'text-gray-900', bg: 'bg-gray-100' },
                        { label: t('bulk_actions.stats.cards.success'), value: stats.totals.success_count, color: 'text-green-600', bg: 'bg-green-50' },
                        { label: t('bulk_actions.stats.cards.warning'), value: stats.totals.warning_count, color: 'text-yellow-600', bg: 'bg-yellow-50' },
                        { label: t('bulk_actions.stats.cards.error'), value: stats.totals.error_count, color: 'text-red-600', bg: 'bg-red-50' }
                    ].map((card, i) => (
                        <div key={i} className={`p-3 rounded-xl border border-gray-100 ${card.bg}`}>
                            <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-1">{card.label}</p>
                            <p className={`text-xl font-black ${card.color}`}>{card.value}</p>
                        </div>
                    ))}
                </div>
            )}

            <div className="flex gap-4 border-b">
                {['all', 'success', 'warning', 'error'].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab as any)}
                        className={`pb-2 px-1 text-xs font-bold transition-all ${activeTab === tab
                            ? 'text-[#5B5BD6] border-b-2 border-[#5B5BD6]'
                            : 'text-gray-400 hover:text-gray-600'
                            }`}
                    >
                        {tab.toUpperCase()} {stats ? `(${tab === 'all' ? stats.totals.total_rows : (stats.totals as any)[`${tab}_count`] || 0})` : ''}
                    </button>
                ))}
            </div>

            <div className="border rounded-xl overflow-hidden bg-white shadow-sm max-h-[300px] overflow-y-auto">
                <CommonTable
                    columns={columns}
                    data={currentLogs}
                    emptyState={
                        <div className="text-center py-12 text-gray-400 flex flex-col items-center gap-2">
                            <AlertCircle className="w-8 h-8 opacity-20" />
                            <p className="text-sm font-medium">No records found for {activeTab}</p>
                        </div>
                    }
                />
            </div>

            <DataTableNewPagination
                key={`${uploadId}-${activeTab}-${paginationKey}`}
                table={table}
                page={page}
                setPage={setPage}
                fetchPage={fetchPageData}
                onPageData={setCurrentLogs}
                moduleKey={`csv-status-${uploadId}-${activeTab}`}
                usePageMeta={true}
            />

            <div className="flex justify-between pt-4 border-t">
                {onBack && (
                    <Button variant="outline" onClick={onBack} disabled={isPolling} className="h-9 px-6 font-semibold">
                        {t("sequence.back_to_mapping")}
                    </Button>
                )}
                <div className="flex gap-3">
                    <Button
                        className="bg-[#5B5BD6] hover:bg-[#4A4AB1] text-white h-9 px-8 font-bold shadow-md"
                        onClick={handleConfirmImport}
                        disabled={isPolling || stats?.totals?.success_count === 0}
                    >
                        Proceed with {stats?.totals?.success_count || 0} Contacts
                    </Button>
                </div>
            </div>
        </div>
    );
};
