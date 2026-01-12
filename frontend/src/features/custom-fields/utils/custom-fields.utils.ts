// src/features/custom-fields/utils/custom-fields.utils.ts

import { CustomField, FieldType } from '../types/custom-fields.types';

/**
 * Generate unique key for a field
 * Format: {{ object.field_name }}
 */
export const generateUniqueKey = (object: string, fieldName: string): string => {
    const sanitizedFieldName = fieldName
        .toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '');

    return `{{ ${object}.${sanitizedFieldName} }}`;
};

/**
 * Check if field type requires options
 */
export const fieldTypeNeedsOptions = (fieldType: FieldType): boolean => {
    return ['dropdown_single', 'dropdown_multiple', 'radio_select'].includes(fieldType);
};

/**
 * Check if field type supports placeholder
 */
export const fieldTypeSupportsPlaceholder = (fieldType: FieldType): boolean => {
    return ![
        'checkbox',
        'radio_select',
        'file_upload',
        'signature',
    ].includes(fieldType);
};

/**
 * Get field type category label
 */
export const getFieldTypeCategory = (fieldType: FieldType): string => {
    const categories: Record<string, FieldType[]> = {
        'Text Input': ['single_line', 'multi_line', 'text_box_list'],
        'Values': ['number', 'phone', 'monetary'],
        'Choosing Options': ['dropdown_single', 'dropdown_multiple', 'radio_select', 'checkbox', 'date_picker'],
        'Others': ['file_upload', 'signature'],
    };

    for (const [category, types] of Object.entries(categories)) {
        if (types.includes(fieldType)) {
            return category;
        }
    }

    return 'Others';
};

/**
 * Validate field options
 */
export const validateFieldOptions = (options: { name: string }[]): string | null => {
    if (!options || options.length === 0) {
        return 'At least one option is required';
    }

    const validOptions = options.filter(opt => opt.name.trim());
    if (validOptions.length === 0) {
        return 'At least one option with a name is required';
    }

    const uniqueNames = new Set(validOptions.map(opt => opt.name.trim().toLowerCase()));
    if (uniqueNames.size !== validOptions.length) {
        return 'Option names must be unique';
    }

    return null;
};

/**
 * Format field for display
 */
export const formatFieldForDisplay = (field: CustomField) => {
    return {
        ...field,
        objectLabel: field.object.charAt(0).toUpperCase() + field.object.slice(1),
        folderLabel: field.folder?.folder_name || 'No Folder',
        typeLabel: field.field_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    };
};

/**
 * Export fields to CSV format
 */
export const exportFieldsToCSV = (fields: CustomField[]): string => {
    const headers = ['Field Name', 'Object', 'Folder', 'Type', 'Unique Key', 'Created On'];

    const rows = fields.map(field => [
        field.field_name,
        field.object,
        field.folder?.folder_name || '',
        field.field_type.replace(/_/g, ' '),
        field.unique_key,
        new Date(field.created_at).toLocaleDateString(),
    ]);

    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    return csvContent;
};

/**
 * Download CSV file
 */
export const downloadCSV = (content: string, filename: string): void => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');

    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};

/**
 * Build query params for API calls
 */
export const buildQueryParams = (params: Record<string, any>): string => {
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            searchParams.append(key, String(value));
        }
    });

    return searchParams.toString();
};

/**
 * Debounce function for search
 */
export const debounce = <T extends (...args: any[]) => any>(
    func: T,
    delay: number
): ((...args: Parameters<T>) => void) => {
    let timeoutId: NodeJS.Timeout;

    return (...args: Parameters<T>) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func(...args), delay);
    };
};