import axios from 'axios';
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

// ============ FIELDS ============
export const getCustomFields = async (
    page: number,
    filters?: CustomFieldsFilters
): Promise<CustomField[]> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());

    if (filters?.search) params.append('search', filters.search);
    if (filters?.object) params.append('object', filters.object);
    if (filters?.folder_id) params.append('folder_id', filters.folder_id);
    if (filters?.is_deleted !== undefined) {
        params.append('is_deleted', filters.is_deleted.toString());
    }

    const response = await axios.get(`${BASE_URL}?${params.toString()}`);
    return response.data.data;
};

export const getTrashedCustomFields = async (
    page: number,
    filters?: CustomFieldsFilters
): Promise<CustomField[]> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());

    if (filters?.search) params.append('search', filters.search);
    if (filters?.object) params.append('object', filters.object);
    if (filters?.folder_id) params.append('folder_id', filters.folder_id);
    if (filters?.is_deleted !== undefined) {
        params.append('is_deleted', filters.is_deleted.toString());
    }

    const response = await axios.get(`${BASE_URL}/trashed?${params.toString()}`);
    return response.data.data;
};

export const getCustomFieldsMeta = async (
    filters?: CustomFieldsFilters
): Promise<MetaShape> => {
    const params = new URLSearchParams();

    if (filters?.search) params.append('search', filters.search);
    if (filters?.object) params.append('object', filters.object);
    if (filters?.folder_id) params.append('folder_id', filters.folder_id);
    if (filters?.is_deleted !== undefined) {
        params.append('is_deleted', filters.is_deleted.toString());
    }

    const response = await axios.get(`${BASE_URL}?${params.toString()}`);
    return response.data;
};

export const getTrashedCustomFieldsMeta = async (
    filters?: CustomFieldsFilters
): Promise<MetaShape> => {
    const params = new URLSearchParams();

    if (filters?.search) params.append('search', filters.search);
    if (filters?.object) params.append('object', filters.object);
    if (filters?.folder_id) params.append('folder_id', filters.folder_id);

    const response = await axios.get(`${BASE_URL}/trashed?${params.toString()}`);
    return response.data;
};

export const getCustomField = async (id: string): Promise<CustomField> => {
    const response = await axios.get(`${BASE_URL}/${id}`);
    return response.data;
};

export const createCustomField = async (data: CreateFolderFieldDto): Promise<CustomField> => {
    const response = await axios.post(BASE_URL, data);
    return response.data;
};

export const updateCustomField = async (data: UpdateFieldDto): Promise<CustomField> => {
    const { id, ...updateData } = data;
    const response = await axios.put(`${BASE_URL}/${id}`, updateData);
    return response.data;
};

export const deleteCustomField = async (id: string): Promise<void> => {
    await axios.delete(`${BASE_URL}/${id}`);
};

export const restoreCustomField = async (id: string): Promise<CustomField> => {
    const response = await axios.patch(`${BASE_URL}/${id}/restore`);
    return response.data;
};

// Bulk operations
export const bulkDeleteCustomFields = async (ids: string[]): Promise<void> => {
    await axios.delete(`${BASE_URL}/bulk-delete`, { data: { ids } });
};

export const bulkRestoreCustomFields = async (ids: string[]): Promise<void> => {
    await axios.patch(`${BASE_URL}/bulk-restore`, { ids });
};

export const bulkMoveCustomFields = async (ids: string[], folderId: number): Promise<void> => {
    await axios.post(`${BASE_URL}/bulk-move`, { ids, folder_id: folderId });
};


// ============ FOLDERS ============
export const getFolders = async (
    page: number,
    filters?: CustomFieldsFilters
): Promise<Folder[]> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());

    if (filters?.search) params.append('search', filters.search);
    if (filters?.object) params.append('object', filters.object);

    const url = filters?.is_deleted ? '/custom-folders/trashed' : '/custom-folders';
    const response = await axios.get(`${url}?${params.toString()}`);
    return response.data.data;
};

export const getFoldersMeta = async (
    filters?: CustomFieldsFilters
): Promise<MetaShape> => {
    const params = new URLSearchParams();

    if (filters?.search) params.append('search', filters.search);
    if (filters?.object) params.append('object', filters.object);

    const url = filters?.is_deleted ? '/custom-folders/trashed' : '/custom-folders';
    const response = await axios.get(`${url}?${params.toString()}`);
    return response.data;
};

export const getFolder = async (id: number): Promise<Folder> => {
    const response = await axios.get(`/custom-folders/${id}`);
    return response.data.data;
};

export const getFolderTypes = async (): Promise<string[]> => {
    const response = await axios.get(`/custom-folders/types`);
    return response.data;
};

export const createFolder = async (data: CreateFolderDto): Promise<Folder> => {
    const response = await axios.post(`/custom-folders`, data);
    return response.data.data;
};

export const updateFolder = async (data: UpdateFolderDto): Promise<Folder> => {
    const { id, ...updateData } = data;
    const response = await axios.put(`/custom-folders/${id}`, updateData);
    return response.data.data;
};

export const deleteFolder = async (id: string | number): Promise<void> => {
    await axios.delete(`/custom-folders/${id}`);
};

export const restoreFolder = async (id: number): Promise<Folder> => {
    const response = await axios.post(`/custom-folders/restore/${id}`);
    return response.data.data;
};