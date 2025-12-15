export interface UploadField {
    columnHeader: string;
    previewData: string[];
    status: 'mapped' | 'pending';
    mappedTo: string | null;
    object: string;
    updateEmptyValues: boolean;
}

export interface MappingOption {
    value: string;
    label: string;
    required: boolean;
    objectType: 'Contact' | 'Company';
}

export interface UploadProgress {
    stage: 'uploading' | 'parsing' | 'mapping' | 'importing' | 'complete' | 'error';
    percentage: number;
    message: string;
    recordsProcessed?: number;
    totalRecords?: number;
}

export interface FileUploadResponse {
    fileId: string;
    fileName: string;
    fileSize: number;
    rowCount: number;
    fields: UploadField[];
    previewRows: Record<string, any>[];
}

export interface ImportRequest {
    fileId: string;
    importMode: 'create-update' | 'create' | 'update';
    mappings: Record<string, string>;
    options: {
        skipEmptyValues: boolean;
        deduplicateBy?: string[];
    };
}

export interface ImportResponse {
    jobId: string;
    status: 'queued' | 'processing' | 'completed' | 'failed';
    createdCount: number;
    updatedCount: number;
    failedCount: number;
    errors?: Array<{
        row: number;
        field: string;
        message: string;
    }>;
}