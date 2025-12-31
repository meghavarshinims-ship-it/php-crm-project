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

    const invalidateFolders = () => {
        queryClient.invalidateQueries({ queryKey: ['custom-fields', 'folders'] });
        queryClient.invalidateQueries({ queryKey: ['custom-fields-folders'] });
    };

    const create = useMutation({
        mutationFn: (data: CreateFolderDto) => createFolder(data),
        onSuccess: () => {
            invalidateFolders();
            toast.success('Folder created successfully', { duration: 3000});
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to create folder', { duration: 3000});
        },
    });

    const update = useMutation({
        mutationFn: (data: UpdateFolderDto) => updateFolder(data),
        onSuccess: () => {
            invalidateFolders();
            toast.success('Folder updated successfully', { duration: 3000});
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to update folder', { duration: 3000});
        },
    });

    const remove = useMutation({
        mutationFn: (id: string | number) => deleteFolder(id),
        onSuccess: () => {
            invalidateFolders();
            toast.success('Folder deleted successfully', { duration: 3000});
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to delete folder', { duration: 3000});
        },
    });

    const restore = useMutation({
        mutationFn: (id: number) => restoreFolder(id),
        onSuccess: () => {
            invalidateFolders();
            toast.success('Folder restored successfully', { duration: 3000});
        },
        onError: (error: any) => {
            toast.error(error?.message || 'Failed to restore folder', { duration: 3000});
        },
    });

    return {
        create,
        update,
        remove,
        restore,
    };
};