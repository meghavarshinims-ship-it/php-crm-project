// src/features/contacts/hooks/useContactUpload.ts

import { api, ImportRequest } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

/**
 * Hook for uploading CSV files
 */
export const useFileUpload = () => {
    const [uploadProgress, setUploadProgress] = useState(0);

    const mutation = useMutation({
        mutationFn: (file: File) =>
            api.contacts.uploadFile(file, (progressEvent: any) => {
                if (progressEvent.total) {
                    const progress = (progressEvent.loaded / progressEvent.total) * 100;
                    setUploadProgress(Math.round(progress));
                }
            }),
        onSuccess: () => {
            setUploadProgress(0);
        },
        onError: () => {
            setUploadProgress(0);
        },
    });

    return {
        uploadFile: mutation.mutate,
        uploadFileAsync: mutation.mutateAsync,
        isUploading: mutation.isPending,
        uploadError: mutation.error,
        uploadData: mutation.data?.data,
        uploadProgress,
        reset: mutation.reset,
    };
};

/**
 * Hook for starting contact import
 */
export const useImportContacts = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (request: ImportRequest) => api.contacts.startImport(request),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['contacts'] });
            queryClient.invalidateQueries({ queryKey: ['bulk-actions'] });
        },
    });
};

/**
 * Hook for polling import progress
 */
export const useImportProgress = (jobId: string | null, enabled: boolean = false) => {
    return useQuery({
        queryKey: ['import-progress', jobId],
        queryFn: async () => {
            const response = await api.contacts.getImportProgress(jobId!);
            return response.data;
        },
        enabled: enabled && !!jobId,
        refetchInterval: (query) => {
            const data = query.state.data;
            // Stop polling when complete or error
            if (data?.data?.stage === 'complete' || data?.data?.stage === 'error') {
                return false;
            }
            return 2000; // Poll every 2 seconds
        },
        retry: false,
    });
};

/**
 * Hook for getting import results
 */
export const useImportResults = (jobId: string | null) => {
    return useQuery({
        queryKey: ['import-results', jobId],
        queryFn: async () => {
            const response = await api.contacts.getImportResults(jobId!);
            return response.data;
        },
        enabled: !!jobId,
    });
};

/**
 * Hook for canceling import
 */
export const useCancelImport = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (jobId: string) => api.contacts.cancelImport(jobId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['import-progress'] });
        },
    });
};

/**
 * Hook for getting field mapping options
 */
export const useFieldOptions = () => {
    return useQuery({
        queryKey: ['field-options'],
        queryFn: async () => {
            const response = await api.contacts.getFieldOptions();
            return response.data;
        },
        staleTime: 1000 * 60 * 60, // 1 hour
    });
};

/**
 * Hook for validating field mappings
 */
export const useValidateMappings = () => {
    return useMutation({
        mutationFn: ({ fileId, mappings }: { fileId: string; mappings: Record<string, string> }) =>
            api.contacts.validateMappings(fileId, mappings),
    });
};

/**
 * Hook for getting bulk actions history
 */
export const useBulkActions = (params?: {
    page?: number;
    per_page?: number;
    status?: string;
    action?: string;
    date_from?: string;
    date_to?: string;
}) => {
    return useQuery({
        queryKey: ['bulk-actions', params],
        queryFn: async () => {
            const response = await api.contacts.getBulkActions(params);
            return response.data;
        },
    });
};

/**
 * Hook for downloading CSV template
 */
export const useDownloadTemplate = () => {
    return useMutation({
        mutationFn: async () => {
            const response = await api.contacts.downloadTemplate();
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'contacts_template.csv');
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        },
    });
};

/**
 * Hook for retrying failed imports
 */
export const useRetryImport = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (jobId: string) => api.contacts.retryImport(jobId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['bulk-actions'] });
            queryClient.invalidateQueries({ queryKey: ['import-progress'] });
        },
    });
};