import { FileUploadResponse } from "@/lib/api";
import axios from "axios";

// Your existing upload function with correct return type
export const uploadFile = async (
    file: any,
    importMode?: string,
    onProgress?: (progress: number) => void
): Promise<FileUploadResponse> => {
    const CHUNK_SIZE = 5 * 1024 * 1024; // 5 MB
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    let uploadId: number | null = null;
    let data = {};

    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append("file", chunk);
        formData.append("file_name", file.name);
        formData.append("chunk_index", chunkIndex.toString());
        formData.append("total_chunks", totalChunks.toString());
        formData.append("type", importMode || "create");

        try {
            const res = await axios.post<FileUploadResponse>("/contacts-upload-file", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            // Calculate progress if backend does not return it
            const currentProgress = Math.round(((chunkIndex + 1) / totalChunks) * 100);

            if (onProgress) {
                // Use backend progress if available, otherwise frontend-calculated
                onProgress(res.data.progress ?? currentProgress);
            }

            if (res.data.upload_id) uploadId = res.data.upload_id;
            if (Object.keys(res.data).length > 0) data = res.data.data;
        } catch (error) {
            console.error(`Chunk ${chunkIndex + 1} upload failed:`, error);
            throw error; // stop uploading on first failure
        }
    }

    // Return final response matching FileUploadResponse type
    return {
        success: true,
        message: "Upload complete",
        upload_id: uploadId ?? undefined,
        progress: 100,
        data: data,
    };
};

export const uploadFieldMapping = async (upload_id: number, mapping: any) => {
    const res = await axios.post(`/contacts-upload-mapping-save/${upload_id}`, mapping);
    return res.data;
};

export const startImport = async (request: any) => {
    const res = await axios.post('/contacts/import', request);
    return res.data;
};

export const getImportProgress = async (jobId: string) => {
    const res = await axios.get(`/contacts/import-progress/${jobId}`);
    return res.data;
};

export const getImportResults = async (jobId: string) => {
    const res = await axios.get(`/contacts/import-results/${jobId}`);
    return res.data;
};

export const cancelImport = async (jobId: string) => {
    const res = await axios.post(`/contacts/cancel-import/${jobId}`);
    return res.data;
};

export const getFieldOptions = async () => {
    const res = await axios.get('/contacts/field-options');
    return res.data;
};

export const validateMappings = async (fileId: string, mappings: Record<string, string>) => {
    const res = await axios.post('/contacts/validate-mappings', { fileId, mappings });
    return res.data;
};

export const getBulkActions = async (params?: any) => {
    const res = await axios.get('/contacts/bulk-actions', { params });
    return res.data;
};

export const downloadTemplate = async () => {
    const res = await axios.get('/contacts/download-template', { responseType: 'blob' });
    return res;
};

export const retryImport = async (jobId: string) => {
    const res = await axios.post(`/contacts/retry-import/${jobId}`);
    return res.data;
};