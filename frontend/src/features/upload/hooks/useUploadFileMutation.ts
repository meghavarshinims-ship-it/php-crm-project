import { FileUploadResponse } from '@/lib/api';
import { useMutation, UseMutationResult } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import { uploadFile } from '../api/workingAPI';

interface UploadMutationVariables {
    file: File;
    onProgress?: (progress: number) => void;
}

// Hook implementation
export const useUploadFileMutation = (): {
    mutation: UseMutationResult<FileUploadResponse, Error, UploadMutationVariables>;
    progress: number;
    resetProgress: () => void;
    initiatedResponse: FileUploadResponse
} => {
    const [progress, setProgress] = useState<number>(0);
    const [initiatedResponse, setInitiatedResponse] = useState<FileUploadResponse>({success: false, message: '', progress: 0});

    const mutation = useMutation<
        FileUploadResponse,
        Error,
        UploadMutationVariables
    >({
        mutationFn: async ({ file, onProgress }) => {
            return uploadFile(file, (currentProgress) => {
                const progressToSet = currentProgress;
                setProgress(progressToSet);
                onProgress?.(progressToSet);
            });
        },
        onSuccess: (data) => {
            console.log('Upload successful:', data);
            setInitiatedResponse(data);
        },
        onError: (error) => {
            console.error('Upload failed:', error);
            setProgress(0);
        },
        onSettled: () => {
            setTimeout(() => setProgress(0), 2000);
        },
    });

    const resetProgress = useCallback(() => {
        setProgress(0);
    }, []);

    return { mutation, progress, resetProgress, initiatedResponse};
};