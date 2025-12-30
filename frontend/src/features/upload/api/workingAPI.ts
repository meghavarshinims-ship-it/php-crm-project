import { FileUploadResponse } from "@/lib/api";
import axios from "axios";
import { ImportRequest } from '../types/upload.types';

const generateUploadSessionId = () => crypto.randomUUID();

const getDynamicChunkSize = (fileSize: number) => {
  if (fileSize < 10 * 1024 * 1024) return 5 * 1024 * 1024;        // 5MB for files < 10MB
  if (fileSize < 50 * 1024 * 1024) return 10 * 1024 * 1024;       // 10MB for files < 50MB
  if (fileSize < 200 * 1024 * 1024) return 20 * 1024 * 1024;      // 20MB for files < 200MB
  if (fileSize < 500 * 1024 * 1024) return 30 * 1024 * 1024;      // 30MB for files < 500MB
  return 50 * 1024 * 1024;                                        // 50MB for large files
};

export const uploadFile = async (
    file: File,
    importMode?: string,
    onProgress?: (progress: number) => void,
    lang?: string
): Promise<FileUploadResponse> => {

    const CHUNK_SIZE = getDynamicChunkSize(file.size); // 5 MB
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

    // NEW: Unique upload session for chunk isolation
    const uploadSessionId = generateUploadSessionId();

    let uploadId: number | null = null;
    let mappingData: any = {};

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

        // NEW: Required for backend temp folder uniqueness
        formData.append("upload_id", uploadSessionId);
        formData.append("lang", lang || "en");

        try {
            const res = await axios.post<FileUploadResponse>(
                "/contacts-upload-file",
                formData,
                { headers: { "Content-Type": "multipart/form-data" } }
            );

            // Progress calculation fallback
            const currentProgress = Math.round(((chunkIndex + 1) / totalChunks) * 100);

            if (onProgress) {
                onProgress(res.data.progress ?? currentProgress);
            }

            // Only returned on last chunk
            if (res.data.upload_id) uploadId = res.data.upload_id;
            if (res.data.data) mappingData = res.data.data;

        } catch (error) {
            console.error(`Chunk ${chunkIndex + 1} upload failed:`, error);
            throw error;
        }
    }

    return {
        success: true,
        message: "Upload complete",
        upload_id: uploadId ?? undefined,
        progress: 100,
        data: mappingData,
    };
};

export const uploadFieldMapping = async (upload_id: number, mapping: Record<string, string>, lang?: string) => {
    const res = await axios.post(`/contacts-upload-mapping-save/${upload_id}`, { ...mapping, lang: lang || "en" });
    return res.data;
};

export const startImport = async (request: ImportRequest, lang?: string) => {
    const res = await axios.post('/contacts/import', { ...request, lang: lang || "en" });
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

export const getBulkActions = async (params?: {
    page?: number;
    per_page?: number;
    status?: string;
    action?: string;
    date_from?: string;
    date_to?: string;
}) => {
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