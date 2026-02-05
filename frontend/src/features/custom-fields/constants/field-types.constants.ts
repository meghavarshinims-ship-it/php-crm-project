// src/features/custom-fields/constants/field-types.constants.ts
import { FieldType } from '../types/custom-fields.types';

export interface FieldTypeOption {
    value: FieldType;
    label: string;
    category: 'text_input' | 'values' | 'choosing_options' | 'others';
}

export const FIELD_TYPES: FieldTypeOption[] = [
    // Text Input
    { value: 'single_line', label: 'Single Line', category: 'text_input' },
    { value: 'multi_line', label: 'Multi Line', category: 'text_input' },
    
    // { value: 'text_box_list', label: 'Text Box List', category: 'text_input' },

    // Values
    { value: 'number', label: 'Number', category: 'values' },
    { value: 'phone', label: 'Phone', category: 'values' },
    // { value: 'monetary', label: 'Monetary', category: 'values' },

    // Choosing Options
    { value: 'dropdown_single', label: 'Dropdown (Single)', category: 'choosing_options' },
    { value: 'dropdown_multiple', label: 'Dropdown (Multiple)', category: 'choosing_options' },
    { value: 'radio_select', label: 'Radio Select', category: 'choosing_options' },
    { value: 'checkbox', label: 'Checkbox', category: 'choosing_options' },
    { value: 'date_picker', label: 'Date Picker', category: 'choosing_options' },

    // Others
    // { value: 'file_upload', label: 'File Upload', category: 'others' },
    // { value: 'signature', label: 'Signature', category: 'others' },
];

export const FIELD_CATEGORIES = [
    { value: 'text_input', label: 'Text Input' },
    { value: 'values', label: 'Values' },
    { value: 'choosing_options', label: 'Choosing Options' },
    // { value: 'others', label: 'Others' },
];

export const OBJECTS = [
    { value: 'contact', label: 'Contact' },
    { value: 'opportunity', label: 'Opportunity' },
    // { value: 'account', label: 'Account' },
];