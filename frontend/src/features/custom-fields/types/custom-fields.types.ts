
export type FieldCategory = 'text_input' | 'values' | 'choosing_options' | 'others';

export type FieldType =
    // Text Input
    | 'single_line'
    | 'multi_line'
    | 'text_box_list'
    // Values
    | 'number'
    | 'phone'
    | 'monetary'
    // Choosing Options
    | 'dropdown_single'
    | 'dropdown_multiple'
    | 'radio_select'
    | 'checkbox'
    | 'date_picker'
    // Others
    | 'file_upload'
    | 'signature';

export interface FieldOption {
    id?: string;
    name: string;
    icon?: string;
}

export interface CustomField {
    id: string;
    field_name: string;
    object: string;
    folder_id?: string;
    folder?: Folder;
    unique_key: string;
    field_type: FieldType;
    placeholder?: string;
    group?: string;
    options?: FieldOption[];
    allow_custom_values?: boolean;
    is_required?: boolean;
    is_deleted?: boolean;
    created_at: string;
    updated_at?: string;
}

export interface Folder {
    id: string;
    folder_name: string;
    object: string;
    fields_count?: number;
    created_at: string;
    updated_at?: string;
}

export interface CustomFieldsFilters {
    search?: string;
    object?: string;
    folder_id?: string;
    is_deleted?: boolean;
    tab?: 'all' | 'folders' | 'deleted';
}

export interface CreateFieldDto {
    field_name: string;
    object: string;
    field_type: FieldType;
    placeholder?: string;
    group?: string;
    options?: FieldOption[];
    allow_custom_values?: boolean;
    is_required?: boolean;
}

export interface UpdateFieldDto extends Partial<CreateFieldDto> {
    id: string;
}

export interface CreateFolderDto {
    folder_name: string;
    object: string;
}

export interface UpdateFolderDto extends Partial<CreateFolderDto> {
    id: string;
}