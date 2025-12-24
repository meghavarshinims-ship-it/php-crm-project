// src/features/contacts/hooks/useUploadFileMutation.ts

import { useMutation, UseMutationResult } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { uploadFile } from '../api/workingAPI';

// ============================================
// TYPES
// ============================================
export interface FileUploadResponse {
    success: boolean;
    message: string;
    progress: number;
    data: {
        upload_id: number;
        file_name: string;
        type: string;
        static_mapping: Record<string, string>;
        file_mapping: Array<{
            key: string;
            label: string;
            preview: string[];
        }>;
    };
}

interface UploadMutationVariables {
    file: File;
    importMode?: string;
    onProgress?: (progress: number) => void;
}

const INITIAL_RESPONSE: FileUploadResponse = {
    success: false,
    message: '',
    progress: 0,
    data: {
        upload_id: 0,
        file_name: '',
        type: '',
        static_mapping: {},
        file_mapping: [],
    },
}
interface UseUploadFileMutationReturn {
    mutation: UseMutationResult<FileUploadResponse, Error, UploadMutationVariables>;
    progress: number;
    resetProgress: () => void;
    initiatedResponse: FileUploadResponse | null;
    isUploading: boolean;
};
// ============================================
// HOOK IMPLEMENTATION
// ============================================
export const useUploadFileMutation = (): UseUploadFileMutationReturn => {
    const [progress, setProgress] = useState<number>(0);
    const [initiatedResponse, setInitiatedResponse] = useState<FileUploadResponse | null>(null);
    const { i18n } = useTranslation();

    const mutation = useMutation<FileUploadResponse, Error, UploadMutationVariables>({
        mutationFn: async ({ file, importMode, onProgress }) => {
            const response = await uploadFile(file, importMode, (currentProgress) => {
                setProgress(currentProgress);
                onProgress?.(currentProgress);
            }, i18n.language);

            // Ensure response matches FileUploadResponse type
            return {
                success: response.success,
                message: response.message || '',
                progress: response.progress || 100,
                data: response.data || INITIAL_RESPONSE.data,
            };
        },
        onSuccess: (data) => {
            console.log('Upload successful:', data);
            setInitiatedResponse(data);
        },
        onError: (error) => {
            console.error('Upload failed:', error);
            setProgress(0);
            setInitiatedResponse({
                ...INITIAL_RESPONSE,
                success: false,
                message: error.message || 'Upload failed',
            });
        },
    });

    const resetProgress = useCallback(() => {
        setProgress(0);
        setInitiatedResponse(null);
    }, []);

    return {
        mutation,
        progress,
        resetProgress,
        initiatedResponse,
        isUploading: mutation.isPending,
    };
};