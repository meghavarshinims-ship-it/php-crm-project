import axios from 'axios';
import i18n from '@/i18n';
import {
    CustomField,
    Folder,
    CustomFieldsFilters,
    UpdateFieldDto,
    CreateFolderFieldDto,
    CreateFolderDto,
    UpdateFolderDto,
    MetaShape,
} from '../types/custom-fields.types';

const BASE_URL = '/custom-folder-fields';

// Helper to get params with language
const getParams = (existingParams?: URLSearchParams) => {
    const params = existingParams || new URLSearchParams();
    params.append('lang', i18n.language);
    return params;
};

// ============ FIELDS ============
export const getCustomFields = async (
    page: number,
    filters?: CustomFieldsFilters,
): Promise<CustomField[]> => {
    const params = getParams();
    params.append('page', page.toString());
    // params.append('per_page', '100');
    if (filters?.label) params.append('label', filters.label);
    if (filters?.type) params.append('type', filters?.type);
    if (filters?.custom_folder_id) params.append('custom_folder_id', filters.custom_folder_id);
    if (filters?.is_deleted !== undefined) {
        params.append('is_deleted', filters.is_deleted.toString());
    }
    if (filters?.limit) params.append('limit', filters.limit);

    const response = await axios.get(`${BASE_URL}?${params.toString()}`);
    return response.data.data;
};

export const getTrashedCustomFields = async (
    page: number,
    filters?: CustomFieldsFilters
): Promise<CustomField[]> => {
    const params = getParams();
    params.append('page', page.toString());

    if (filters?.label) params.append('label', filters.label);
    if (filters?.type) params.append('type', filters?.type);
    if (filters?.custom_folder_id) params.append('custom_folder_id', filters.custom_folder_id);
    if (filters?.is_deleted !== undefined) {
        params.append('is_deleted', filters.is_deleted.toString());
    }
    if (filters?.limit) params.append('limit', filters.limit.toString());

    const response = await axios.get(`${BASE_URL}/trashed?${params.toString()}`);
    return response.data.data;
};

export const getCustomFieldsMeta = async (
    filters?: CustomFieldsFilters
): Promise<MetaShape> => {
    const params = getParams();

    if (filters?.label) params.append('label', filters.label);
    if (filters?.limit) params.append('limit', filters.limit);
    if (filters?.type) params.append('type', filters?.type);
    if (filters?.custom_folder_id) params.append('custom_folder_id', filters.custom_folder_id);
    if (filters?.is_deleted !== undefined) {
        params.append('is_deleted', filters.is_deleted.toString());
    }
    // params.append('per_page', '100');

    const response = await axios.get(`${BASE_URL}?${params.toString()}`);
    return response.data;
};

export const getTrashedCustomFieldsMeta = async (
    filters?: CustomFieldsFilters
): Promise<MetaShape> => {
    const params = getParams();

    if (filters?.label) params.append('label', filters.label);
    if (filters?.type) params.append('type', filters?.type);
    if (filters?.custom_folder_id) params.append('custom_folder_id', filters.custom_folder_id);
    if (filters?.limit) params.append('limit', filters.limit.toString());

    const response = await axios.get(`${BASE_URL}/trashed?${params.toString()}`);
    return response.data;
};

export const getCustomField = async (id: string): Promise<CustomField> => {
    const response = await axios.get(`${BASE_URL}/${id}`, { params: { lang: i18n.language } });
    return response.data;
};

export const createCustomField = async (data: CreateFolderFieldDto): Promise<CustomField> => {
    const response = await axios.post(`${BASE_URL}?lang=${i18n.language}`, data);
    return response.data;
};

export const updateCustomField = async (data: UpdateFieldDto): Promise<CustomField> => {
    const { id, ...updateData } = data;
    const response = await axios.put(`${BASE_URL}/${id}?lang=${i18n.language}`, updateData);
    return response.data;
};

export const deleteCustomField = async (id: string): Promise<void> => {
    await axios.delete(`${BASE_URL}/${id}?lang=${i18n.language}`);
};

export const restoreCustomField = async (id: string): Promise<CustomField> => {
    const response = await axios.patch(`${BASE_URL}/${id}/restore?lang=${i18n.language}`);
    return response.data;
};

// Bulk operations
export const bulkDeleteCustomFields = async (ids: string[]): Promise<void> => {
    await axios.delete(`${BASE_URL}/bulk-delete?lang=${i18n.language}`, { data: { ids } });
};

export const bulkRestoreCustomFields = async (ids: string[]): Promise<void> => {
    await axios.patch(`${BASE_URL}/bulk-restore?lang=${i18n.language}`, { ids });
};

export const bulkMoveCustomFields = async (fields: {
    id: string;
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
    };
    sort_order: number;
    deletable: boolean;
}[], folderId: number): Promise<void> => {
    const payload = {
        custom_folder_id: folderId,
        ids: fields.map(field => parseInt(field.id))
    };

    await axios.post(`${BASE_URL}/bulk-update-custom-folder?lang=${i18n.language}`, payload);
};


// ============ FOLDERS ============
export const getFolders = async (
    page: number,
    filters?: CustomFieldsFilters
): Promise<Folder[]> => {
    const params = getParams();
    params.append('page', page.toString());

    if (filters?.label) params.append('label', filters.label);
    if (filters?.type) params.append('type', filters?.type);
    if (filters?.limit) params.append('limit', filters.limit);

    const url = filters?.is_deleted ? '/custom-folders/trashed' : '/custom-folders';
    const response = await axios.get(`${url}?${params.toString()}`);
    return response.data.data;
};

export const getFoldersMeta = async (
    filters?: CustomFieldsFilters
): Promise<MetaShape> => {
    const params = getParams();

    if (filters?.label) params.append('label', filters.label);
    if (filters?.type) params.append('type', filters?.type);
    if (filters?.limit) params.append('limit', filters.limit);

    const url = filters?.is_deleted ? '/custom-folders/trashed' : '/custom-folders';
    const response = await axios.get(`${url}?${params.toString()}`);
    return response.data;
};

export const getFolder = async (id: number): Promise<Folder> => {
    const response = await axios.get(`/custom-folders/${id}`, { params: { lang: i18n.language } });
    return response.data.data;
};

export const getFolderTypes = async (): Promise<string[]> => {
    const response = await axios.get(`/custom-folders/types`, { params: { lang: i18n.language } });
    return response.data;
};

export const createFolder = async (data: CreateFolderDto): Promise<Folder> => {
    const response = await axios.post(`/custom-folders?lang=${i18n.language}`, data);
    return response.data.data;
};

export const updateFolder = async (data: UpdateFolderDto): Promise<Folder> => {
    const { id, ...updateData } = data;
    const response = await axios.put(`/custom-folders/${id}?lang=${i18n.language}`, updateData);
    return response.data.data;
};

export const deleteFolder = async (id: string | number): Promise<void> => {
    await axios.delete(`/custom-folders/${id}?lang=${i18n.language}`);
};

export const restoreFolder = async (id: number): Promise<Folder> => {
    const response = await axios.post(`/custom-folders/restore/${id}?lang=${i18n.language}`);
    return response.data.data;
};