import Papa from 'papaparse';

export interface ParsedCSVData {
    headers: string[];
    rows: Record<string, any>[];
    rowCount: number;
}

export const parseCSVFile = (file: File): Promise<ParsedCSVData> => {
    return new Promise((resolve, reject) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            transformHeader: (header: string) => header.trim(),
            complete: (results: Papa.ParseResult) => {
                resolve({
                    headers: results.meta.fields || [],
                    rows: results.data as Record<string, any>[],
                    rowCount: results.data.length,
                });
            },
            error: (error: Error) => {
                reject(new Error(`CSV parsing failed: ${error.message}`));
            },
        });
    });
};

export const validateCSVFile = (file: File): { valid: boolean; error?: string } => {
    const maxSize = 1024 * 1024 * 1024; // 1GB
    const allowedTypes = ['text/csv', 'application/vnd.ms-excel'];

    if (file.size > maxSize) {
        return {
            valid: false,
            error: 'File size exceeds 1GB limit',
        };
    }

    if (!allowedTypes.includes(file.type) && !file.name.endsWith('.csv')) {
        return {
            valid: false,
            error: 'Invalid file type. Please upload a CSV file',
        };
    }

    return { valid: true };
};