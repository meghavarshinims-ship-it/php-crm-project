import React, { useState } from 'react';
import { BarChart3, MoreVertical } from 'lucide-react';
import { ColumnDef, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import { format } from 'date-fns';
import BulkActionStatsDialog from './BulkActionStatsDialog';
import { useBulkActions, usePrefetchBulkActions } from '../hooks/useBulkActions';
import type { BulkActionItem, BulkActionFilters } from '../types/bulk-actions.types';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { CommonTable } from '@/components/common-table/CommonTable';
import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState';
import DataTableNewPagination from '@/components/common-table/pagination/DataTableNewPagination';
import { Skeleton } from '@/components/ui/skeleton';

const BulkActionsTableSkeleton: React.FC = () => (
    <div className="bg-white rounded-lg shadow-sm">
        {/* Table Header Skeleton */}
        <div className="border-b border-gray-200">
            <div className="flex items-center justify-between p-4">
                <Skeleton className="h-8 w-40" />
                <div className="flex gap-2">
                    <Skeleton className="h-8 w-24" />
                    <Skeleton className="h-8 w-24" />
                </div>
            </div>
        </div>

        {/* Table Content Skeleton */}
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
                {/* Table Header */}
                <thead className="bg-gray-50">
                    <tr>
                        {[...Array(8)].map((_, i) => (
                            <th key={i} className="px-4 py-3 text-left">
                                <Skeleton className="h-4 w-20" />
                            </th>
                        ))}
                    </tr>
                </thead>

                {/* Table Body Skeleton */}
                <tbody className="bg-white divide-y divide-gray-200">
                    {[...Array(5)].map((_, rowIndex) => (
                        <tr key={rowIndex} className="hover:bg-gray-50">
                            {/* Action Label */}
                            <td className="px-4 py-3">
                                <Skeleton className="h-4 w-32" />
                            </td>

                            {/* Operation */}
                            <td className="px-4 py-3">
                                <Skeleton className="h-4 w-16" />
                            </td>

                            {/* Status */}
                            <td className="px-4 py-3">
                                <Skeleton className="h-6 w-20 rounded-full" />
                            </td>

                            {/* User */}
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-8 w-8 rounded-full" />
                                    <Skeleton className="h-4 w-24" />
                                </div>
                            </td>

                            {/* Created */}
                            <td className="px-4 py-3">
                                <div className="space-y-1">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-3 w-16" />
                                </div>
                            </td>

                            {/* Completed */}
                            <td className="px-4 py-3">
                                <div className="space-y-1">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-3 w-16" />
                                </div>
                            </td>

                            {/* Statistics */}
                            <td className="px-4 py-3">
                                <Skeleton className="h-5 w-5" />
                            </td>

                            {/* Actions */}
                            <td className="px-4 py-3">
                                <Skeleton className="h-8 w-8" />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>

        {/* Pagination Skeleton */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
            <Skeleton className="h-4 w-32" />
            <div className="flex gap-2">
                <Skeleton className="h-8 w-8" />
                <Skeleton className="h-8 w-8" />
                <Skeleton className="h-8 w-8" />
                <Skeleton className="h-8 w-8" />
            </div>
        </div>
    </div>
);

const BulkActionsPage: React.FC = () => {
    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState<BulkActionFilters>({});
    const [statsDialog, setStatsDialog] = useState<{
        open: boolean;
        actionId: number | null;
        actionLabel: string;
    }>({
        open: false,
        actionId: null,
        actionLabel: '',
    });

    const { data: bulkActions, isLoading } = useBulkActions(page, filters);
    const prefetchBulkActions = usePrefetchBulkActions();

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
            .substring(0, 2);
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


    const columns: ColumnDef<any>[] = [
        {
            accessorKey: 'action_label',
            header: 'Action Label',
            cell: ({ row }) => (
                <span className="text-sm text-gray-900 font-medium">
                    {row.original.file_name}
                </span>
            ),
        },
        {
            accessorKey: 'operation',
            header: 'Operation',
            cell: () => (
                <span className="text-sm text-gray-900">{"Import"}</span>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${row.original.status === 'uploaded'
                        ? 'bg-green-100 text-green-800'
                        : row.original.status === 'Processing'
                            ? 'bg-blue-100 text-blue-800'
                            : row.original.status === 'Failed'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-800'
                        }`}
                >
                    {row.original.status}
                </span>
            ),
        },
        {
            accessorKey: 'user',
            header: 'User',
            cell: ({ row }) => {
                // const user = row.original.user;
                const user = {
                    id: 1,
                    name: 'John Doe',
                    initials: 'JD',
                    color: 'bg-blue-500',
                };
                const initials = getUserInitials(user.name);
                const bgColor = getAvatarColor(user.name);

                return (
                    <div className="flex items-center gap-2">
                        <div
                            className={`w-8 h-8 rounded-full ${bgColor} flex items-center justify-center text-white text-xs font-medium`}
                        >
                            {initials}
                        </div>
                        <span className="text-sm text-gray-900">{user.name}</span>
                    </div>
                );
            },
        },
        {
            accessorKey: 'created_at',
            header: 'Created (MST)',
            cell: ({ row }) => {
                const date = new Date(row.original.created_at);
                return (
                    <div className="flex flex-col text-sm">
                        <span className="text-gray-900">
                            {format(date, 'MMM dd yyyy')}
                        </span>
                        <span className="text-gray-500">{format(date, 'hh:mm a')}</span>
                    </div>
                );
            },
        },
        {
            accessorKey: 'completed_at',
            header: 'Completed (MST)',
            cell: ({ row }) => {
                if (!row.original.completed_at) {
                    return <span className="text-sm text-gray-400">-</span>;
                }
                const date = new Date(row.original.completed_at);
                return (
                    <div className="flex flex-col text-sm">
                        <span className="text-gray-900">
                            {format(date, 'MMM dd yyyy')}
                        </span>
                        <span className="text-gray-500">{format(date, 'hh:mm a')}</span>
                    </div>
                );
            },
        },
        {
            id: 'statistics',
            header: 'Statistics',
            cell: ({ row }) => {
                if (row.original.status !== 'Complete') {
                    return null;
                }
                return (
                    <button
                        onClick={() =>
                            handleStatsClick(row.original.id, row.original.action_label)
                        }
                        className="text-blue-600 hover:text-blue-800 transition-colors"
                    >
                        <BarChart3 className="h-5 w-5" />
                    </button>
                );
            },
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem
                            onClick={() =>
                                handleStatsClick(row.original.id, row.original.action_label)
                            }
                        >
                            View Statistics
                        </DropdownMenuItem>
                        <DropdownMenuItem>Download Report</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ];

    const table = useReactTable({
        data: bulkActions?.data || [],
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    })

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Header */}
                    <div className="mb-6">
                        <Skeleton className="h-8 w-48 mb-2" />
                        <Skeleton className="h-4 w-96" />
                    </div>

                    {/* Filters */}
                    <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
                        <div className="flex flex-wrap gap-4">
                            <div className="flex-1 min-w-[200px]">
                                <Skeleton className="h-4 w-24 mb-2" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                            <div className="flex-1 min-w-[200px]">
                                <Skeleton className="h-4 w-24 mb-2" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                            <div className="flex-1 min-w-[200px]">
                                <Skeleton className="h-4 w-24 mb-2" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                        </div>
                    </div>

                    {/* Table Skeleton */}
                    <BulkActionsTableSkeleton />
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">Bulk Actions</h1>
                    <p className="text-gray-600 mt-1">
                        View detailed statistics and progress information for your bulk action request
                    </p>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
                    <div className="flex flex-wrap gap-4">
                        <div className="flex-1 min-w-[200px]">
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                                Date From
                            </label>
                            <input
                                type="date"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                onChange={(e) =>
                                    setFilters((prev) => ({ ...prev, date_from: e.target.value }))
                                }
                            />
                        </div>
                        <div className="flex-1 min-w-[200px]">
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                                Date To
                            </label>
                            <input
                                type="date"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                onChange={(e) =>
                                    setFilters((prev) => ({ ...prev, date_to: e.target.value }))
                                }
                            />
                        </div>
                        <div className="flex-1 min-w-[200px]">
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                                Status
                            </label>
                            <Select
                                value={filters.status || 'all'}
                                onValueChange={(value) =>
                                    setFilters((prev) => ({
                                        ...prev,
                                        status: value === 'all' ? undefined : value,
                                    }))
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="All Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="Complete">Complete</SelectItem>
                                    <SelectItem value="Processing">Processing</SelectItem>
                                    <SelectItem value="Failed">Failed</SelectItem>
                                    <SelectItem value="Queued">Queued</SelectItem>
                                </SelectContent>
                            </Select>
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
                <div className="bg-white rounded-lg shadow-sm">
                    <div className="">
                        <CommonTable<BulkActionItem>
                            columns={columns as any}
                            data={bulkActions?.data || []}
                            emptyState={
                                <EmptyCardState
                                    title="No bulk actions found"
                                    description="Start by importing or exporting contacts"
                                />
                            }
                        />
                    </div>

                    {/* Pagination */}
                    {bulkActions && (
                        <DataTableNewPagination
                            table={table}
                            page={page}
                            setPage={(p) => {
                                setPage(p);
                                // Prefetch next page
                                if (p < bulkActions.meta.last_page) {
                                    prefetchBulkActions(p + 1, filters);
                                }
                            }}
                            fetchMeta={async () => bulkActions.meta as any}
                            fetchPage={async () => bulkActions.data as any}
                            moduleKey="bulk-actions"
                            filters={filters}
                        />
                    )}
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