// src/features/contacts/hooks/useContactUpload.ts

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    uploadFile,
    uploadFieldMapping,
    startImport,
    getImportProgress,
    getImportResults,
    cancelImport,
    getFieldOptions,
    validateMappings,
    getBulkActions,
    downloadTemplate,
    retryImport,
} from '../api/workingAPI';
import { ImportRequest } from '../types/upload.types';

/**
 * Hook for uploading CSV files
 */
export const useFileUpload = () => {
    const [uploadProgress, setUploadProgress] = useState(0);

    const mutation = useMutation({
        mutationFn: (file: File) =>
            uploadFile(file, undefined, (progress: number) => {
                setUploadProgress(progress);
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
        uploadData: mutation.data,
        uploadProgress,
        reset: mutation.reset,
    };
};

/**
 * Hook for starting contact import
 */
export const useImportContacts = () => {
    const queryClient = useQueryClient();
    const { i18n } = useTranslation();

    return useMutation({
        mutationFn: (request: ImportRequest) => startImport(request, i18n.language),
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
            const response = await getImportProgress(jobId!);
            return response;
        },
        enabled: enabled && !!jobId,
        refetchInterval: (query) => {
            const data = query.state.data;
            // Stop polling when complete or error
            if (data?.stage === 'complete' || data?.stage === 'error') {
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
            const response = await getImportResults(jobId!);
            return response;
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
        mutationFn: (jobId: string) => cancelImport(jobId),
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
            const response = await getFieldOptions();
            return response;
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
            validateMappings(fileId, mappings),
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
            const response = await getBulkActions(params);
            return response;
        },
    });
};

/**
 * Hook for downloading CSV template
 */
export const useDownloadTemplate = () => {
    return useMutation({
        mutationFn: async () => {
            const response = await downloadTemplate();
            const url = window.URL.createObjectURL(response.data);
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
 * Hook for saving field mappings
 */
export const useSaveFieldMapping = () => {
  const { i18n } = useTranslation();
  return useMutation({
    mutationFn: ({ uploadId, mapping }: { uploadId: number; mapping: any }) =>
      uploadFieldMapping(uploadId, mapping, i18n.language),
  });
};

/**
 * Hook for retrying failed imports
 */
export const useRetryImport = () => {
  const queryClient = useQueryClient();

  return useMutation({
      mutationFn: (jobId: string) => retryImport(jobId),
      onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['bulk-actions'] });
          queryClient.invalidateQueries({ queryKey: ['import-progress'] });
      },
  });
};