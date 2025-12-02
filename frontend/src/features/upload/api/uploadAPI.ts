// src/features/contacts/api/uploadAPI.ts

import { api } from "@/lib/api";
import { UploadProgress } from "../types/types_constants";
import { FileUploadResponse, ImportRequest, ImportResponse } from "../types/upload.types";

export const contactsApi = {
    // Upload CSV file with chunked upload for large files
    uploadFile: async (
        file: File,
        onProgress?: (progress: number) => void
    ): Promise<FileUploadResponse> => {
        const response = await api.contacts.uploadFile(file, (progressEvent: any) => {
            if (progressEvent.total) {
                const progress = (progressEvent.loaded / progressEvent.total) * 100;
                onProgress?.(progress);
            }
        });
        return response.data;
    },

    // Validate field mappings
    validateMappings: async (
        fileId: string,
        mappings: Record<string, string>
    ): Promise<{ valid: boolean; errors: string[] }> => {
        const response = await api.contacts.validateMappings(fileId, mappings);
        return response.data;
    },

    // Start import process
    startImport: async (request: ImportRequest): Promise<ImportResponse> => {
        const response = await api.contacts.startImport(request);
        return response.data;
    },

    // Poll import progress
    getImportProgress: async (jobId: string): Promise<UploadProgress> => {
        const response = await api.contacts.getImportProgress(jobId);
        return response.data.data; // Extract nested data
    },

    // Get import results
    getImportResults: async (jobId: string): Promise<ImportResponse> => {
        const response = await api.contacts.getImportResults(jobId);
        return response.data;
    },

    // Cancel import
    cancelImport: async (jobId: string): Promise<void> => {
        await api.contacts.cancelImport(jobId);
    },

    // Get available field options
    getFieldOptions: async () => {
        const response = await api.contacts.getFieldOptions();
        return response.data;
    },

    // Get bulk actions history
    getBulkActions: async (params?: {
        page?: number;
        per_page?: number;
        status?: string;
        action?: string;
        date_from?: string;
        date_to?: string;
    }) => {
        const response = await api.contacts.getBulkActions(params);
        return response.data;
    },

    // Download CSV template
    downloadTemplate: async (): Promise<void> => {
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

    // Retry failed import
    retryImport: async (jobId: string): Promise<ImportResponse> => {
        const response = await api.contacts.retryImport(jobId);
        return response.data;
    },
};