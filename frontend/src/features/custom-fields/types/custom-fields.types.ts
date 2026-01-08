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
    fields: {
        label?: string,
        input_type?: string,
        industry_type?: string[],
        placeholder?: string,
        required?: boolean,
        values?: string,
        api_url?: string,
        validation?: string
        selection_type?: 'single' | 'multiple',
        options?: FieldOption[]
    };
    custom_folder: {
        id: number;
        key: string;
        deletable: boolean;
        type: string;
        fields: {
            labels?: {
                homeBuilder?: string;
                default?: string;
            },
            label?: string;
        }
    };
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
    key: string;
    sort_order?: number;
    deletable?: boolean;
    custom_folder_id?: number;
    object: string;
    field_name: string;
}

// ✅ Updated Folder interface to match your API
export interface Folder {
    id: number;
    key: string;
    deletable: boolean;
    type: string; // 'contact', 'opportunity', etc.
    fields: {
        label?: string;
        collapsed?: boolean;
        industry_type?: string[];
        labels?: {
            homeBuilder?: string;
            default?: string;
            [key: string]: string | undefined;
        };
        condition?: {
            industry?: string[];
            [key: string]: any;
        };
    };
    custom_folder_fields_count?: number; // We can add this on frontend if needed
    created_at: string;
    updated_at: string;
    folder_name: string;
}

export interface CustomFieldsFilters {
    label?: string;
    object?: string;
    custom_folder_id?: string;
    is_deleted?: boolean;
    tab?: 'all' | 'folders' | 'deleted';
    type?: string;
    limit?: string;
    lang?: string;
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
    folder_id?: string;
}

export interface UpdateFieldDto extends Partial<CreateFieldDto> {
    id: string;
}

// ✅ Updated to match your API structure
export interface CreateFolderDto {
    key: string;
    type: string;
    deletable?: boolean;
    fields: {
        label?: string;
        collapsed?: boolean;
        industry_type?: string[];
        labels?: {
            homeBuilder?: string;
            default?: string;
            [key: string]: string | undefined;
        };
    };
}

export interface UpdateFolderDto extends Partial<CreateFolderDto> {
    id: number;
}

// ✅ Updated MetaShape to match your pagination structure
export interface MetaShape {
    meta: {
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
        has_more: boolean;
    };
}

// ✅ API Response wrapper
export interface ApiResponse<T> {
    status: boolean;
    message: string;
    data: T;
    pagination?: {
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
        has_more: boolean;
    };
}

// New Types for Folder Fields
export interface CustomFolderField {
    id: number;
    key: string;
    label: string;
    fields: {
        label: string;
        input_type: string;
        placeholder?: string;
        required?: boolean;
        value?: string | string[];
        industry_type?: string[];
        selection_type?: 'single' | 'multiple';
        options?: string[];
        api_url?: string;
        validation?: string;
    };
    sort_order: number;
    deletable: boolean;
    custom_folder_id: number;
    custom_folder?: Folder;
    created_at: string;
    updated_at: string;
}

export interface CreateFolderFieldDto {
    custom_folder_id: number;
    key: string;
    label: string;
    fields: {
        label: string;
        input_type: string;
        placeholder?: string;
        required?: boolean;
        value?: string;
        industry_type?: string[];
        selection_type?: 'single' | 'multiple';
        options?: string[];
        api_url?: string;
    };
    sort_order?: number;
    deletable?: boolean;
}

export interface UpdateFolderFieldDto extends Partial<CreateFolderFieldDto> {
    id: number;
}
