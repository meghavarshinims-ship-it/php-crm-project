// src/features/upload/hooks/useBulkActions.ts

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { BulkActionFilters, BulkActionStatsResponse } from '../types/bulk-actions.types';

export const useBulkActions = (
    page: number = 1,
    filters?: BulkActionFilters
) => {
    return useQuery({
        queryKey: ['bulk-actions', page, filters],
        queryFn: async () => {
            const response = await api.contacts.getBulkActions({
                page,
                per_page: 10,
                ...filters,
            });
            return response.data;
        },
        staleTime: 30000, // 30 seconds
    });
};

export const useBulkActionStats = (actionId: number | null, params: any) => {
    return useQuery<BulkActionStatsResponse | null>({
        queryKey: ['bulk-action-stats', actionId],
        queryFn: async () => {
            if (!actionId) return null;
            const response = await api.contacts.getBulkActionStats(actionId, params);
            return response.data.data as unknown as BulkActionStatsResponse;
        },
        enabled: !!actionId,
    });
};

export const useDownloadBulkActionReport = () => {

    return useMutation({
        mutationFn: async (actionId: number) => {
            const response = await api.contacts.downloadBulkActionReport(actionId);

            // Create download link
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `bulk-action-${actionId}-report.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        },
    });
};

// Prefetch next page
export const usePrefetchBulkActions = () => {
    const queryClient = useQueryClient();

    return (page: number, filters?: BulkActionFilters) => {
        queryClient.prefetchQuery({
            queryKey: ['bulk-actions', page, filters],
            queryFn: async () => {
                const response = await api.contacts.getBulkActions({
                    page,
                    per_page: 20,
                    ...filters,
                });
                return response.data;
            },
        });
    };
};