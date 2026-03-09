import React, { useState, useEffect } from 'react';
import { BarChart3, CalendarIcon } from 'lucide-react';
import { ColumnDef, getCoreRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import { format } from 'date-fns';
import { useQueryClient } from '@tanstack/react-query';
import BulkActionStatsDialog from './BulkActionStatsDialog';
import { usePrefetchBulkActions } from '../hooks/useBulkActions';
import type { BulkActionItem, BulkActionFilters } from '../types/bulk-actions.types';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { CommonTable } from '@/components/common-table/CommonTable';
import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState';
import DataTableNewPagination from '@/components/common-table/pagination/DataTableNewPagination';
// import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import showEmptyIcon from "@/assets/Contact/tableListEmpty.svg"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from '@/components/ui/calendar';
import { DateRange } from 'react-day-picker';
import { useTranslation } from 'react-i18next';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import i18n from '@/i18n';
// const BulkActionsTableSkeleton: React.FC = () => (
//     <div className="bg-white rounded-lg shadow-sm">
//         {/* Table Header Skeleton */}
//         <div className="border-b border-gray-200">
//             <div className="flex items-center justify-between p-4">
//                 <Skeleton className="h-8 w-40" />
//                 <div className="flex gap-2">
//                     <Skeleton className="h-8 w-24" />
//                     <Skeleton className="h-8 w-24" />
//                 </div>
//             </div>
//         </div>

//         {/* Table Content Skeleton */}
//         <div className="overflow-x-auto">
//             <table className="min-w-full divide-y divide-gray-200">
//                 {/* Table Header */}
//                 <thead className="bg-gray-50">
//                     <tr>
//                         {[...Array(8)].map((_, i) => (
//                             <th key={i} className="px-4 py-3 text-left">
//                                 <Skeleton className="h-4 w-20" />
//                             </th>
//                         ))}
//                     </tr>
//                 </thead>

//                 {/* Table Body Skeleton */}
//                 <tbody className="bg-white divide-y divide-gray-200">
//                     {[...Array(5)].map((_, rowIndex) => (
//                         <tr key={rowIndex} className="hover:bg-gray-50">
//                             {/* Action Label */}
//                             <td className="px-4 py-3">
//                                 <Skeleton className="h-4 w-32" />
//                             </td>

//                             {/* Operation */}
//                             <td className="px-4 py-3">
//                                 <Skeleton className="h-4 w-16" />
//                             </td>

//                             {/* Status */}
//                             <td className="px-4 py-3">
//                                 <Skeleton className="h-6 w-20 rounded-full" />
//                             </td>

//                             {/* User */}
//                             <td className="px-4 py-3">
//                                 <div className="flex items-center gap-2">
//                                     <Skeleton className="h-8 w-8 rounded-full" />
//                                     <Skeleton className="h-4 w-24" />
//                                 </div>
//                             </td>

//                             {/* Created */}
//                             <td className="px-4 py-3">
//                                 <div className="space-y-1">
//                                     <Skeleton className="h-4 w-24" />
//                                     <Skeleton className="h-3 w-16" />
//                                 </div>
//                             </td>

//                             {/* Completed */}
//                             <td className="px-4 py-3">
//                                 <div className="space-y-1">
//                                     <Skeleton className="h-4 w-24" />
//                                     <Skeleton className="h-3 w-16" />
//                                 </div>
//                             </td>

//                             {/* Statistics */}
//                             <td className="px-4 py-3">
//                                 <Skeleton className="h-5 w-5" />
//                             </td>

//                             {/* Actions */}
//                             <td className="px-4 py-3">
//                                 <Skeleton className="h-8 w-8" />
//                             </td>
//                         </tr>
//                     ))}
//                 </tbody>
//             </table>
//         </div>

//         {/* Pagination Skeleton */}
//         <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
//             <Skeleton className="h-4 w-32" />
//             <div className="flex gap-2">
//                 <Skeleton className="h-8 w-8" />
//                 <Skeleton className="h-8 w-8" />
//                 <Skeleton className="h-8 w-8" />
//                 <Skeleton className="h-8 w-8" />
//             </div>
//         </div>
//     </div>
// );

const BulkActionsPage: React.FC = () => {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState<BulkActionFilters>({});
    const [bulkActionsData, setBulkActionsData] = useState<any[]>([]);
    const [statsDialog, setStatsDialog] = useState<{
        open: boolean;
        actionId: number | null;
        actionLabel: string;
    }>({
        open: false,
        actionId: null,
        actionLabel: '',
    });
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: undefined,
        to: undefined,
    });
    const [visibleMonth, setVisibleMonth] = useState<Date | undefined>();

    const prefetchBulkActions = usePrefetchBulkActions();

    // Auto-refresh data every 10 seconds
    useEffect(() => {
        const interval = setInterval(() => {
            // Invalidate and refetch bulk-actions queries
            queryClient.invalidateQueries({ queryKey: ['bulk-actions'] });
        }, 10000);

        return () => clearInterval(interval);
    }, [queryClient]);

    // Update filters when date range changes
    // Note: DataTableNewPagination automatically resets page to 1 when filters change
    useEffect(() => {
        if (dateRange?.from && dateRange?.to) {
            const dateFrom = format(dateRange.from, 'yyyy-MM-dd');
            const dateTo = format(dateRange.to, 'yyyy-MM-dd');
            setFilters((prev) => ({
                ...prev,
                date_from: dateFrom,
                date_to: dateTo,
            }));
        } else {
            setFilters((prev) => ({
                ...prev,
                date_from: undefined,
                date_to: undefined,
            }));
        }
    }, [dateRange]);

    // Function to fetch bulk actions data for pagination
    const fetchBulkActionsData = async (pageNum: number, pageFilters?: BulkActionFilters) => {
        const response = await api.contacts.getBulkActions({
            page: pageNum,
            per_page: 10,
            lang: i18n.language,
            ...pageFilters,
        });
        return response.data.data;
    };

    // Function to fetch meta data for pagination
    // Note: This makes a separate API call, but it's necessary for pagination to work correctly
    // The DataTableNewPagination component requires metadata separately from data
    const fetchBulkActionsMeta = async (pageFilters?: BulkActionFilters) => {
        const response = await api.contacts.getBulkActions({
            page: 1, // We need meta for current filters, page doesn't matter for meta
            per_page: 10,
            lang: i18n.language,
            ...pageFilters,
        });
        return {
            meta: {
                total: response.data.meta.total,
                last_page: response.data.meta.last_page,
                per_page: response.data.meta.per_page,
            }
        };
    };

    const handleStatsClick = (actionId: number, actionLabel: string) => {
        setStatsDialog({
            open: true,
            actionId,
            actionLabel,
        });
    };

    const handleCloseStats = () => {
        setStatsDialog({
            open: false,
            actionId: null,
            actionLabel: '',
        });
    };

    const getUserInitials = (name: string): string => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 1);
    };

    const getAvatarColor = (name: string): string => {
        const colors = [
            'bg-blue-500',
            'bg-green-500',
            'bg-yellow-500',
            'bg-purple-500',
            'bg-pink-500',
            'bg-indigo-500',
        ];
        const index = name.charCodeAt(0) % colors.length;
        return colors[index];
    };

    const getStatusLabel = (status: string) => {
        if (status === 'completed') return t('bulk_actions.table.status.completed');
        if (status === 'uploaded') return t('bulk_actions.table.status.uploaded');
        if (status === 'failed') return t('bulk_actions.table.status.failed');
        if (status === 'processing') return t('bulk_actions.table.status.processing');
        if (status === 'Queued' || status === 'queued') return t('bulk_actions.table.status.processing');
        return status;
    };

    const getTypeLabel = (type: string) => {
        if (type === 'create') return t('bulk_actions.table.type.create');
        if (type === 'update') return t('bulk_actions.table.type.update');
        if (type === 'create-or-update') return t('bulk_actions.table.type.create_or_update');
        return type;
    };

    const columns: ColumnDef<any>[] = [
        {
            accessorKey: 'action_label',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.table.columns.action_label')}</p>,
            cell: ({ row }) => (
                <span className="text-sm text-gray-900 font-medium">
                    {row.original.file_name}
                </span>
            ),
        },
        {
            accessorKey: 'type',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.table.columns.type')}</p>,
            cell: ({ row }) => (
                <span className="font-medium text-xs text-[#64676E]">
                    {getTypeLabel(row.original.type)}
                </span>
            ),
        },
        {
            accessorKey: 'status',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.table.columns.status')}</p>,
            cell: ({ row }) => (
                <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-medium text-xs text-[#64676E] ${row.original.status === 'completed'
                        ? 'bg-green-100 text-green-800'
                        : row.original.status === 'uploaded'
                            ? 'bg-blue-100 text-blue-800'
                            : row.original.status === 'failed'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-orange-100 text-orange-800'
                        }`}
                >
                    {getStatusLabel(row.original.status)}
                </span>
            )
        },
        {
            accessorKey: 'user',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.table.columns.user')}</p>,
            cell: ({ row }) => {
                const user = row.original.employee;
                const initials = getUserInitials(user.name);
                const bgColor = getAvatarColor(user.name);

                return (
                    <div className="flex items-center gap-2">
                        <div
                            className={`w-8 h-8 rounded-full ${bgColor} flex items-center justify-center text-white text-xs font-medium`}
                        >
                            {initials}
                        </div>
                        <span className="font-medium text-xs text-[#64676E]">{user.name}</span>
                    </div>
                );
            },
        },
        {
            accessorKey: 'created_at',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.table.columns.created_at')}</p>,
            cell: ({ row }) => {
                // Use the formatted date directly from backend
                return (
                    <div className="flex flex-col text-sm">
                        <span className="text-gray-900">
                            {row.original.formatted_created_at || '-'}
                        </span>
                    </div>
                );
            },
        },
        {
            accessorKey: 'completed_at',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.table.columns.completed_at')}</p>,
            cell: ({ row }) => {
                if (!row.original.completed_at) {
                    return <span className="text-sm text-gray-400">-</span>;
                }
                // Use the formatted date directly from backend
                return (
                    <div className="flex flex-col text-sm">
                        <span className="text-gray-900">
                            {row.original.formatted_completed_at || '-'}
                        </span>
                    </div>
                );
            },
        },
        {
            id: 'statistics',
            header: () => <p className='font-bold text-black'>{t('bulk_actions.table.columns.statistics')}</p>,
            cell: ({ row }) => {
                const isQueued = row.original.status === 'Queued' || row.original.status === 'queued';
                return (
                    <button
                        onClick={() =>
                            handleStatsClick(row.original.id, row.original.action_label)
                        }
                        className={`text-black/60 hover:text-black transition-colors ${isQueued ? 'opacity-50 cursor-not-allowed' : ''}`}
                        disabled={isQueued}
                    >
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <BarChart3 className="h-6 w-6" />
                                </TooltipTrigger>
                                {isQueued && <TooltipContent>
                                    <p>{t('bulk_actions.table.columns.statistics_queued_message')}</p>
                                </TooltipContent>}
                            </Tooltip>
                        </TooltipProvider>
                    </button>
                );
            },
        }
    ];

    const table = useReactTable({
        data: bulkActionsData,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
    })

    return (
        <div className="min-h-screen bg-white">
            <div className="px-2 sm:px-4 py-4">
                {/* Filters */}
                <div className="bg-white rounded-lg mb-3">
                    <div className="flex flex-wrap gap-4">
                        <div className="flex items-center gap-2">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="w-[240px] justify-start bg-white text-[13px] gap-1">
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {dateRange?.from
                                            ? `${format(dateRange.from, "dd MMM yyyy").toUpperCase()} - ${format(
                                                dateRange.to!,
                                                "dd MMM yyyy"
                                            ).toUpperCase()}`
                                            : t('common.select_date_range')}
                                    </Button>
                                </PopoverTrigger>

                                <PopoverContent className="w-auto p-2" align="start">
                                    <Calendar
                                        mode="range"
                                        numberOfMonths={2}
                                        selected={dateRange}
                                        onSelect={(value) => setDateRange(value || undefined)}
                                        month={visibleMonth}
                                        onMonthChange={setVisibleMonth}
                                        initialFocus
                                        showOutsideDays={false}
                                        disabled={(date) => date > new Date()}
                                        classNames={{
                                            months: 'flex flex-col sm:flex-row gap-4',
                                        }}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                        <div className="flex min-w-[200px] items-center">
                            <Select
                                value={filters.status || 'all'}
                                onValueChange={(value) =>
                                    setFilters((prev) => ({
                                        ...prev,
                                        status: value === 'all' ? undefined : value,
                                    }))
                                }
                            >
                                <SelectTrigger className="[&>svg]:!text-black [&>svg]:opacity-100">
                                    <SelectValue placeholder={t('bulk_actions.filters.all_status')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        {t('bulk_actions.filters.all_status')}
                                    </SelectItem>
                                    <SelectItem value="completed">
                                        {t('bulk_actions.table.status.completed')}
                                    </SelectItem>
                                    <SelectItem value="processing">
                                        {t('bulk_actions.table.status.processing')}
                                    </SelectItem>
                                    <SelectItem value="failed">
                                        {t('bulk_actions.table.status.failed')}
                                    </SelectItem>
                                    <SelectItem value="queued">
                                        {t('bulk_actions.table.status.queued')}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            {dateRange?.from && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setDateRange(undefined)}
                                    className="text-gray-500 hover:text-gray-700"
                                >
                                    {t('common.clear')}
                                </Button>
                            )}
                        </div>
                        {/* <div className="flex-1 min-w-[200px]">
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                                Operation
                            </label>
                            <Select
                                value={filters.operation || 'all'}
                                onValueChange={(value) =>
                                    setFilters((prev) => ({
                                        ...prev,
                                        operation: value === 'all' ? undefined : value,
                                    }))
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="All Actions" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Actions</SelectItem>
                                    <SelectItem value="Import">Import</SelectItem>
                                    <SelectItem value="Export">Export</SelectItem>
                                    <SelectItem value="Delete">Delete</SelectItem>
                                </SelectContent>
                            </Select>
                        </div> */}
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-lg">
                    <CommonTable<BulkActionItem>
                        columns={columns as any}
                        data={bulkActionsData}
                        emptyState={
                            <EmptyCardState
                                title={
                                    filters.status
                                        ? t('bulk_actions.table.empty.filter_description_with_status', {
                                            status: (
                                                filters.status === 'completed' ? t('bulk_actions.table.status.completed_small') :
                                                    filters.status === 'processing' ? t('bulk_actions.table.status.processing_small') :
                                                        filters.status === 'failed' ? t('bulk_actions.table.status.failed_small') :
                                                            filters.status === 'queued' ? t('bulk_actions.table.status.queued_small') : filters.status
                                            )
                                        })
                                        : (filters.date_from || filters.date_to)
                                            ? t('bulk_actions.table.empty.filter_description')
                                            : t('bulk_actions.table.empty.title')
                                }
                                description={
                                    (filters.status || filters.date_from || filters.date_to)
                                        ? ""
                                        : t('bulk_actions.table.empty.description')
                                }
                                imageSrc={showEmptyIcon}
                            />
                        }
                    />

                    {/* Pagination */}
                    <DataTableNewPagination
                        table={table}
                        page={page}
                        setPage={(p) => {
                            setPage(p);
                            // Prefetch next page
                            prefetchBulkActions(p + 1, filters);
                        }}
                        fetchMeta={fetchBulkActionsMeta}
                        fetchPage={fetchBulkActionsData}
                        onPageData={(data) => {
                            setBulkActionsData(data);
                        }}
                        moduleKey="bulk-actions"
                        filters={filters}
                    />
                </div>
            </div>

            {/* Statistics Dialog */}
            <BulkActionStatsDialog
                open={statsDialog.open}
                onClose={handleCloseStats}
                actionId={statsDialog.actionId}
                actionLabel={statsDialog.actionLabel}
            />
        </div>
    );
};

export default BulkActionsPage;