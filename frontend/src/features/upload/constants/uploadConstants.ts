export const MAX_FILE_SIZE = 1024 * 1024 * 1024; // 1GB
export const ALLOWED_FILE_TYPES = ['text/csv', 'application/vnd.ms-excel'];
export const CHUNK_SIZE = 1024 * 1024 * 10; // 10MB chunks

export const IMPORT_MODES = [
    {
        value: 'create-update',
        label: 'Create and update contacts',
        description: 'Create new contacts and update existing ones',
    },
    {
        value: 'create',
        label: 'Create contacts',
        description: 'Only create new contacts, skip existing',
    },
    {
        value: 'update',
        label: 'Update contacts',
        description: 'Only update existing contacts',
    },
] as const;

export const POLL_INTERVAL = 2000; // 2 seconds
export const MAX_RETRIES = 3;