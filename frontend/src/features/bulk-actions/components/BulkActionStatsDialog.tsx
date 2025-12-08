// src/features/upload/components/BulkActionStatsDialog.tsx

import React, { useState } from 'react';
import { X, Download, Loader2 } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useBulkActionStats, useDownloadBulkActionReport } from '../hooks/useBulkActions';
import { ColumnDef } from '@tanstack/react-table';
import type { BulkActionStats } from '../types/bulk-actions.types';
import { CommonTable } from '@/components/common-table/CommonTable';

interface BulkActionStatsDialogProps {
    open: boolean;
    onClose: () => void;
    actionId: number | null;
    actionLabel: string;
}

const BulkActionStatsDialog: React.FC<BulkActionStatsDialogProps> = ({
    open,
    onClose,
    actionId,
}) => {
    const [activeTab, setActiveTab] = useState<'all' | 'success' | 'error'>('all');
    const { data: stats, isLoading } = useBulkActionStats(actionId);
    const downloadReport = useDownloadBulkActionReport();

    const handleDownload = () => {
        if (actionId) {
            downloadReport.mutate(actionId);
        }
    };

    const columns: ColumnDef<BulkActionStats>[] = [
        {
            accessorKey: 'id',
            header: 'ID',
            cell: ({ row }) => (
                <span className="text-sm text-gray-900">{row.original.id}</span>
            ),
        },
        {
            accessorKey: 'identifier',
            header: 'Identifier',
            cell: ({ row }) => (
                <span className="text-sm text-gray-900">{row.original.identifier}</span>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${row.original.status === 'Success'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                >
                    {row.original.status}
                </span>
            ),
        },
    ];

    const filteredData = stats?.items.filter((item) => {
        if (activeTab === 'all') return true;
        if (activeTab === 'success') return item.status === 'Success';
        if (activeTab === 'error') return item.status === 'Error';
        return true;
    }) || [];

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
                <DialogHeader className="flex flex-row items-center justify-between pb-4">
                    <DialogTitle className="text-xl font-bold">
                        Bulk Delete Stats
                    </DialogTitle>
                    <button
                        onClick={onClose}
                        className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </DialogHeader>

                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                    </div>
                ) : stats ? (
                    <div className="flex-1 overflow-auto">
                        {/* Statistics Cards */}
                        <div className="grid grid-cols-3 gap-4 mb-6">
                            <div className="bg-white border rounded-lg p-4">
                                <p className="text-sm text-gray-600 mb-1">All</p>
                                <p className="text-3xl font-bold text-gray-900">{stats.all}</p>
                            </div>
                            <div className="bg-white border rounded-lg p-4">
                                <p className="text-sm text-gray-600 mb-1">Success</p>
                                <div className="flex items-baseline gap-2">
                                    <p className="text-3xl font-bold text-gray-900">{stats.success}</p>
                                    <p className="text-lg font-semibold text-green-600">
                                        {stats.successPercentage.toFixed(0)}%
                                    </p>
                                </div>
                            </div>
                            <div className="bg-white border rounded-lg p-4">
                                <p className="text-sm text-gray-600 mb-1">Error</p>
                                <div className="flex items-baseline gap-2">
                                    <p className="text-3xl font-bold text-gray-900">{stats.error}</p>
                                    <p className="text-lg font-semibold text-yellow-600">
                                        {stats.errorPercentage.toFixed(0)}%
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="flex gap-6 border-b mb-4">
                            <button
                                onClick={() => setActiveTab('all')}
                                className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'all'
                                        ? 'text-blue-600 border-b-2 border-blue-600'
                                        : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                All
                            </button>
                            <button
                                onClick={() => setActiveTab('success')}
                                className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'success'
                                        ? 'text-blue-600 border-b-2 border-blue-600'
                                        : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Success
                            </button>
                            <button
                                onClick={() => setActiveTab('error')}
                                className={`pb-2 px-1 text-sm font-medium transition-colors ${activeTab === 'error'
                                        ? 'text-blue-600 border-b-2 border-blue-600'
                                        : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                Error
                            </button>
                        </div>

                        {/* Table */}
                        <div className="border rounded-lg overflow-hidden">
                            <CommonTable<BulkActionStats>
                                columns={columns}
                                data={filteredData}
                                emptyState={
                                    <div className="text-center py-8 text-gray-500">
                                        No {activeTab} records found
                                    </div>
                                }
                            />
                        </div>

                        {/* Download Button */}
                        <div className="mt-6 flex justify-start">
                            <Button
                                onClick={handleDownload}
                                disabled={downloadReport.isPending}
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                            >
                                {downloadReport.isPending ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Downloading...
                                    </>
                                ) : (
                                    <>
                                        <Download className="mr-2 h-4 w-4" />
                                        Download
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-8 text-gray-500">
                        No statistics available
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default BulkActionStatsDialog;