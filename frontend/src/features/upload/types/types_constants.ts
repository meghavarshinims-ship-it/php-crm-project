export interface UploadField {
    columnHeader: string;
    previewData: string[];
    status: 'mapped' | 'pending';
    mappedTo: string | null;
    object: string;
}

export interface MappingOption {
    value: string;
    label: string;
    required: boolean;
}

export interface UploadProgress {
    stage: 'uploading' | 'parsing' | 'mapping' | 'importing' | 'complete';
    percentage: number;
    message: string;
}

export const FIELD_MAPPING_OPTIONS: MappingOption[] = [
    { value: 'firstName', label: 'First Name', required: false },
    { value: 'lastName', label: 'Last Name', required: false },
    { value: 'email', label: 'Email', required: false },
    { value: 'phone', label: 'Phone', required: false },
    { value: 'businessName', label: 'Business Name', required: false },
    { value: 'homePhone', label: 'Home Phone No', required: false },
    { value: 'additionalEmail', label: 'Additional Email', required: false },
    { value: 'additionalPhone', label: 'Additional Phone', required: false },
    { value: 'tags', label: 'Tags', required: false },
];

export const IMPORT_MODES = [
    { value: 'create-update', label: 'Create and update contacts' },
    { value: 'create', label: 'Create contacts' },
    { value: 'update', label: 'Update contacts' }
];

// ============================================
// MOCK API SIMULATION
// ============================================

export const simulateFileUpload = (file: File): Promise<{ fileId: string; fields: UploadField[] }> => {
    return new Promise((resolve) => {
        setTimeout(() => {
            const mockFields: UploadField[] = [
                {
                    columnHeader: 'First Name',
                    previewData: ['John', 'Doe'],
                    status: 'mapped',
                    mappedTo: 'firstName',
                    object: 'Contact'
                },
                {
                    columnHeader: 'Last Name',
                    previewData: ['Doe', 'Cat'],
                    status: 'mapped',
                    mappedTo: 'lastName',
                    object: 'Contact'
                },
                {
                    columnHeader: 'Additional Email',
                    previewData: ['thines3745@gmail.com', 'thines3746@gmail.com'],
                    status: 'pending',
                    mappedTo: null,
                    object: 'Contact'
                },
                {
                    columnHeader: 'Additional Phone',
                    previewData: ['9.29898E+11', '9.29781E+11'],
                    status: 'pending',
                    mappedTo: null,
                    object: 'Contact'
                },
                {
                    columnHeader: 'Business Name',
                    previewData: ['Textile', 'Textile'],
                    status: 'mapped',
                    mappedTo: 'businessName',
                    object: 'Contact'
                },
                {
                    columnHeader: 'Phone',
                    previewData: ['9.47028E+11', '9.47003E+11'],
                    status: 'mapped',
                    mappedTo: 'phone',
                    object: 'Contact'
                },
                {
                    columnHeader: 'Tags',
                    previewData: ['Education, Sports', 'Education, Sports'],
                    status: 'mapped',
                    mappedTo: 'tags',
                    object: 'Contact'
                }
            ];
            resolve({ fileId: 'file_123', fields: mockFields });
        }, 1500);
    });
};

export const simulateImport = (fileId: string, mappings: Record<string, string>, mode: string): Promise<void> => {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve();
        }, 2000);
    });
};