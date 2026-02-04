import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    getFolders,
    getFoldersMeta,
    createFolder,
    updateFolder,
    deleteFolder,
    getFolder,
    getFolderTypes,
    restoreFolder,
} from '../api/custom-fields.api';
import { CustomFieldsFilters, CreateFolderDto, UpdateFolderDto } from '../types/custom-fields.types';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';

export const useFolders = (page: number, filters?: CustomFieldsFilters, options?: any) => {
    return useQuery({
        queryKey: ['custom-fields', 'folders', page, filters],
        queryFn: () => getFolders(page, filters),
        staleTime: 1000 * 30,
        refetchOnWindowFocus: false,
        ...options,
    });
};

export const useFoldersMeta = (filters?: CustomFieldsFilters, options?: any) => {
    return useQuery({
        queryKey: ['custom-fields', 'folders', 'meta', filters],
        queryFn: () => getFoldersMeta(filters),
        staleTime: 1000 * 60 * 2,
        refetchOnWindowFocus: false,
        ...options,
    });
};

export const useFolder = (id: number) => {
    return useQuery({
        queryKey: ['custom-fields', 'folders', id],
        queryFn: () => getFolder(id),
        enabled: !!id,
    });
};

export const useFolderTypes = () => {
    return useQuery({
        queryKey: ['custom-fields', 'folders', 'types'],
        queryFn: getFolderTypes,
        staleTime: 1000 * 60 * 60, // 1 hour
    });
};

export const useFolderMutations = () => {
    const queryClient = useQueryClient();
    const { t } = useTranslation();

    const invalidateFolders = () => {
        // Broad invalidation for all custom field related queries
        queryClient.invalidateQueries({
            predicate: (query) => {
                const firstKey = query.queryKey[0];
                return typeof firstKey === 'string' && (
                    firstKey === 'custom-fields' ||
                    firstKey.startsWith('custom-fields-')
                );
            }
        });
    };

    const create = useMutation({
        mutationFn: (data: CreateFolderDto) => createFolder(data),
        onSuccess: () => {
            invalidateFolders();
            toast.success(t('custom_fields.messages.folder_created'), { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || t('custom_fields.messages.folder_created_failed'), { duration: 3000 });
        },
    });

    const update = useMutation({
        mutationFn: (data: UpdateFolderDto) => updateFolder(data),
        onSuccess: () => {
            invalidateFolders();
            toast.success(t('custom_fields.messages.folder_updated'), { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || t('custom_fields.messages.folder_updated_failed'), { duration: 3000 });
        },
    });

    const remove = useMutation({
        mutationFn: (id: string | number) => deleteFolder(id),
        onSuccess: () => {
            invalidateFolders();
            toast.success(t('custom_fields.messages.folder_deleted'), { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || t('custom_fields.messages.folder_deleted_failed'), { duration: 3000 });
        },
    });

    const restore = useMutation({
        mutationFn: (id: number) => restoreFolder(id),
        onSuccess: () => {
            invalidateFolders();
            toast.success(t('custom_fields.messages.folder_restored'), { duration: 3000 });
        },
        onError: (error: any) => {
            toast.error(error?.message || t('custom_fields.messages.folder_restored_failed'), { duration: 3000 });
        },
    });

    return {
        create,
        update,
        remove,
        restore,
    };
};